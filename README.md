# IntelliDesk – AI-Powered Personal Assistant

IntelliDesk is an AI-powered personal assistant that allows users to interact with PDF documents, ask questions, and have general conversations using a locally running Large Language Model (LLM).

It combines Retrieval-Augmented Generation (RAG) with a full-stack web application to provide document-based question answering and general AI assistance.

## Features

### 1. Document Mode
- Upload and manage PDF documents.
- Extract text from uploaded PDFs.
- Split extracted text into smaller chunks.
- Generate text embeddings using Sentence Transformers.
- Retrieve relevant information using FAISS.
- Generate answers using the retrieved document context.
- Display source page references with answers.

### 2. General AI Mode
- Ask general knowledge and technical questions.
- Have casual conversations with the AI assistant.
- Ask follow-up questions using conversation history.
- Receive responses from a locally running Gemma 2 model.

### 3. User Management
- User registration and login.
- JWT-based authentication.
- User-specific document management.
- Persistent chat history.
- Logout and authentication protection.

## Technologies Used

| Component | Technologies |
|---|---|
| Frontend | React, Vite, CSS |
| Backend | Python, Django, Django REST Framework |
| Authentication | JWT |
| Language Model | Gemma 2 (2B) |
| LLM Runtime | Ollama |
| Embeddings | Sentence Transformers |
| Vector Search | FAISS |
| PDF Processing | PyMuPDF |
| Database | SQLite |

## System Architecture

React Frontend → Django REST API → AI Processing

**Document Mode:**

PDF Upload → Text Extraction → Text Chunking → Embeddings → FAISS Retrieval → Relevant Context → Gemma 2 → Answer with Sources

**General AI Mode:**

User Question → Django Backend → Ollama (Gemma 2) → AI Response


## Application Screenshots

### Login Page
![IntelliDesk Login](screenshots/login.png)

### Dashboard
![IntelliDesk Dashboard](screenshots/dashboard.png)

### Document Mode
![Document Question Answering](screenshots/document-mode.png)

### General AI Mode
![General AI Conversation](screenshots/general-ai.png)


## Project Structure

```text
IntelliDesk/
│
├── backend/
│   ├── config/
│   ├── core/
│   │   ├── embeddings.py
│   │   ├── llm.py
│   │   ├── rag.py
│   │   ├── search.py
│   │   ├── models.py
│   │   ├── serializers.py
│   │   └── views.py
│   ├── manage.py
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
└── .gitignore
```

## Installation and Setup

### Prerequisites
- Python 3.12 or compatible version
- Node.js and npm
- Ollama

### 1. Clone the repository

```bash
git clone https://github.com/ranadeep04/IntelliDesk.git
cd IntelliDesk
```

### 2. Backend Setup

```bash
cd backend

python -m venv venv
```

Activate the virtual environment on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Apply migrations:

```bash
python manage.py migrate
```

Start the Django server:

```bash
python manage.py runserver
```

Backend runs at `http://127.0.0.1:8000/`.

### 3. Start Ollama

Install Ollama and download the model:

```bash
ollama pull gemma2:2b
```

Run the model:

```bash
ollama run gemma2:2b
```

Keep Ollama running while using IntelliDesk.

### 4. Frontend Setup

Open another terminal:

```bash
cd frontend

npm install

npm run dev
```

Open `http://localhost:5173/` in your browser.

## AI Workflow

IntelliDesk uses Retrieval-Augmented Generation (RAG) to answer questions from uploaded PDF documents.

1. PDF documents are processed and their text is extracted.
2. Extracted text is divided into manageable chunks.
3. Sentence Transformers converts text chunks into embeddings.
4. FAISS retrieves relevant chunks based on the user's question.
5. Retrieved context is passed to Gemma 2.
6. The model generates an answer grounded in the retrieved document content.

## Future Improvements

- Improve response accuracy and reliability.
- Enhance conversational capabilities.
- Add support for additional document formats.
- Improve deployment and production configuration.

## Author

**Ranadeep Reddy**

GitHub: https://github.com/ranadeep04

---

*IntelliDesk – Your Personal AI Assistant.*