
import faiss
import numpy as np

from .embeddings import generate_embeddings


def create_faiss_index(texts):
    """
    Create a FAISS index from document text chunks.
    """

    if not texts:
        raise ValueError("No text chunks available for indexing.")

    embeddings = generate_embeddings(texts)

    embeddings = np.asarray(embeddings, dtype="float32")

    dimension = embeddings.shape[1]

    # Inner product with normalized vectors gives cosine similarity.
    index = faiss.IndexFlatIP(dimension)

    index.add(embeddings)

    return index


def search_chunks(query, texts, index, top_k=3):
    """
    Find the most relevant document chunks for a question.
    """

    if not texts:
        return []

    query_embedding = generate_embeddings([query])

    query_embedding = np.asarray(
        query_embedding,
        dtype="float32"
    )

    k = min(top_k, len(texts))

    scores, indices = index.search(query_embedding, k)

    results = []

    for score, idx in zip(scores[0], indices[0]):
        if idx == -1:
            continue

        results.append({
            "text": texts[idx],
            "similarity": float(score)
        })

    return results
