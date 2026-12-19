
import pymupdf


def extract_pdf_text(document):
    extracted_pages = []

    pdf = pymupdf.open(document.file.path)

    try:
        for page_number, page in enumerate(pdf, start=1):
            text = page.get_text("text").strip()

            if text:
                extracted_pages.append({
                    "page_number": page_number,
                    "text": text
                })
    finally:
        pdf.close()

    return extracted_pages


def chunk_text(text, chunk_size=800, overlap=150):
    """
    Split extracted text into overlapping chunks.
    """

    if chunk_size <= 0 or overlap < 0 or overlap >= chunk_size:
        raise ValueError("Invalid chunk size or overlap.")

    words = text.split()
    chunks = []

    start = 0

    while start < len(words):
        end = start + chunk_size

        chunk = " ".join(words[start:end])

        if chunk.strip():
            chunks.append(chunk)

        start += chunk_size - overlap

    return chunks


def create_document_chunks(pages):
    """
    Create chunks while preserving their original page numbers.
    """

    all_chunks = []

    for page in pages:
        page_chunks = chunk_text(page["text"])

        for index, chunk in enumerate(page_chunks):
            all_chunks.append({
                "page_number": page["page_number"],
                "chunk_index": index,
                "text": chunk
            })

    return all_chunks
