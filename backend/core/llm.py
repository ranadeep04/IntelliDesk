
import json
import urllib.request
import urllib.error

OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL_NAME = "gemma2:2b"


def call_ollama(prompt, temperature=0, num_predict=120):
    payload = {
        "model": MODEL_NAME,
        "prompt": prompt,
        "stream": False,
        "keep_alive": "10m",
        "options": {
            "temperature": temperature,
            "num_predict": num_predict,
            "num_ctx": 4096
        }
    }

    data = json.dumps(payload).encode("utf-8")

    request = urllib.request.Request(
        OLLAMA_URL,
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST"
    )

    try:
        with urllib.request.urlopen(request, timeout=180) as response:
            result = json.loads(
                response.read().decode("utf-8")
            )

        answer = result.get("response", "").strip()

        if not answer:
            raise Exception(
                "The AI model returned an empty response."
            )

        return answer

    except urllib.error.URLError as error:
        raise Exception(
            f"Could not connect to Ollama: {error}"
        )

    except TimeoutError:
        raise Exception(
            "Ollama took too long to respond. Please try again."
        )


def generate_answer(question, context):

    if not context or not context.strip():
        return (
            "I could not find relevant information "
            "in the uploaded documents."
        )

    prompt = f"""You are IntelliDesk, a precise PDF question-answering assistant.

RULES:
1. Answer using ONLY the provided document context.
2. Identify exactly what the user is asking.
3. Do not confuse names, dates, titles, or tasks.
4. Return complete titles when requested.
5. Keep answers direct and relevant.
6. Do not add unrelated information.
7. If the answer is unavailable, respond:
"The uploaded document does not contain this information."

DOCUMENT CONTEXT:
{context}

QUESTION:
{question}

ANSWER:
"""

    return call_ollama(
        prompt,
        temperature=0,
        num_predict=120
    )


def generate_general_answer(question, history=None):

    history_text = ""

    if history:
        for message in history:
            role = (
                "User"
                if message.role == "user"
                else "Assistant"
            )

            history_text += f"{role}: {message.content}\n"

    prompt = f"""You are IntelliDesk, a helpful and reliable AI assistant.

YOUR TASK:
Understand the user's question and provide a correct, useful answer.

INSTRUCTIONS:
1. Answer the exact question directly.
2. Understand spelling mistakes and informal language.
3. Give correct and standard technical definitions.
4. For full-form questions, provide the full form first.
5. Explain concepts using simple English.
6. Use conversation history to understand follow-up questions.
7. Never invent technical definitions or facts.
8. If you are unsure, clearly admit it.
9. Do not ask unnecessary questions.
10. Keep simple answers short.
11. Give examples only when useful.
12. Use headings and bullet points when they improve readability.
13. Do not claim to access the internet or real-time information.

IMPORTANT FACT:
In Artificial Intelligence, RAG stands for Retrieval-Augmented Generation.

CONVERSATION HISTORY:
{history_text}

CURRENT USER QUESTION:
{question}

Give a direct and accurate answer:

ANSWER:
"""

    return call_ollama(
        prompt,
        temperature=0.1,
        num_predict=180
    )
