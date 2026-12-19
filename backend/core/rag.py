
from core.models import Document
from core.services import extract_pdf_text, create_document_chunks
from core.search import create_faiss_index, search_chunks
from core.llm import generate_answer
from core.factual_answers import get_direct_answer


def answer_document_question(user, document_id, question):

    try:
        document = Document.objects.get(
            id=document_id,
            user=user
        )
    except Document.DoesNotExist:
        raise ValueError("Document not found.")

    # 1. Extract original PDF text
    pages = extract_pdf_text(document)

    if not pages:
        return {
            "answer": "No readable text was found in this PDF.",
            "sources": []
        }

    # 2. Try direct factual extraction first
    direct_result = get_direct_answer(question, pages)

    if direct_result:
        page_number = direct_result["page"]

        page_text = next(
            (
                page["text"]
                for page in pages
                if page["page_number"] == page_number
            ),
            ""
        )

        return {
            "answer": direct_result["answer"],
            "sources": [
                {
                    "page": page_number,
                    "text": page_text[:300]
                }
            ]
        }

    # 3. Continue with normal RAG if no direct answer
    chunks = create_document_chunks(pages)

    if not chunks:
        return {
            "answer": "No readable text was found in this PDF.",
            "sources": []
        }

    texts = [chunk["text"] for chunk in chunks]

    # 4. Create FAISS index
    index = create_faiss_index(texts)

    # 5. Retrieve relevant chunks
    results = search_chunks(
        question,
        texts,
        index,
        top_k=3
    )

    if not results:
        return {
            "answer": "The uploaded document does not contain this information.",
            "sources": []
        }

    # 6. Match retrieved chunks with their page numbers
    source_chunks = []

    for result in results:
        for chunk in chunks:
            if chunk["text"] == result["text"]:
                if chunk not in source_chunks:
                    source_chunks.append(chunk)
                break

    # 7. Prepare context for Gemma
    context_parts = []

    for chunk in source_chunks:
        context_parts.append(
            f"Page {chunk['page_number']}:\n{chunk['text']}"
        )

    context = "\n\n".join(context_parts)

    # 8. Generate answer
    answer = generate_answer(question, context)

    # 9. Prepare source references
    sources = [
        {
            "page": chunk["page_number"],
            "text": chunk["text"][:300]
        }
        for chunk in source_chunks
    ]

    return {
        "answer": answer,
        "sources": sources
    }
