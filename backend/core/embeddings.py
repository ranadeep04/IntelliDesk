
from sentence_transformers import SentenceTransformer

# Load a lightweight, pretrained embedding model
model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")


def generate_embeddings(texts):
    """
    Convert text into numerical embeddings.
    """

    embeddings = model.encode(
        texts,
        convert_to_numpy=True,
        normalize_embeddings=True
    )

    return embeddings
