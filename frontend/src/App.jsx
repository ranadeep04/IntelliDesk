
import { useEffect, useState } from "react";
import axios from "axios";
import {
  BrainCircuit,
  FileText,
  Upload,
  Trash2,
  LogOut,
  Search,
  Sparkles,
  LayoutDashboard,
  Clock,
  FileUp,
  Menu,
  X,
  MessageCircle,
  Send,
  Plus,
  Bot,
  User,
  ChevronRight,
} from "lucide-react";
import "./App.css";

const API_URL = "http://127.0.0.1:8000/api";

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config) => {
  const access = localStorage.getItem("access");

  if (access) {
    config.headers.Authorization = `Bearer ${access}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      !originalRequest?._retry &&
      localStorage.getItem("refresh")
    ) {
      originalRequest._retry = true;

      try {
        const refreshResponse = await axios.post(
          `${API_URL}/token/refresh/`,
          {
            refresh: localStorage.getItem("refresh"),
          }
        );

        const newAccess = refreshResponse.data.access;

        localStorage.setItem("access", newAccess);

        originalRequest.headers.Authorization =
          `Bearer ${newAccess}`;

        return api(originalRequest);
      } catch (refreshError) {
        localStorage.removeItem("access");
        localStorage.removeItem("refresh");
        localStorage.removeItem("username");

        window.location.reload();

        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

function App() {
  const [token, setToken] = useState(
    localStorage.getItem("access")
  );

  const [username, setUsername] = useState(
    localStorage.getItem("username") || ""
  );

  const [isRegister, setIsRegister] = useState(false);
  const [authUsername, setAuthUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [documents, setDocuments] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [activeSection, setActiveSection] = useState("dashboard");

  const [selectedDocument, setSelectedDocument] = useState(null);
  const [chatMode, setChatMode] = useState("general");

  const [question, setQuestion] = useState("");
  const [chatMessages, setChatMessages] = useState([]);
  const [asking, setAsking] = useState(false);
  const [chatError, setChatError] = useState("");
  const [chatSessionId, setChatSessionId] = useState(null);

  const [chatSessions, setChatSessions] = useState([]);
  const [loadingChats, setLoadingChats] = useState(false);

  const loadDocuments = async () => {
    try {
      setLoading(true);

      const response = await api.get("/documents/");

      setDocuments(response.data);
      setError("");
    } catch (err) {
      setError(
        "Unable to load documents. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const loadChats = async () => {
    try {
      setLoadingChats(true);

      const response = await api.get("/chats/");

      setChatSessions(response.data);
    } catch (err) {
      console.error(
        "Unable to load chat history:",
        err
      );
    } finally {
      setLoadingChats(false);
    }
  };

  useEffect(() => {
    if (token) {
      loadDocuments();
      loadChats();
    }
  }, [token]);

  useEffect(() => {
    if (activeSection === "assistant") {
      document
        .getElementById("ai-assistant-section")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    }
  }, [activeSection]);

  const handleAuth = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    try {
      if (isRegister) {
        await api.post("/register/", {
          username: authUsername,
          email,
          password,
        });

        setSuccess(
          "Registration successful. Please log in."
        );

        setIsRegister(false);
        setPassword("");
      } else {
        const response = await api.post("/login/", {
          username: authUsername,
          password,
        });

        const access = response.data.access;
        const refresh = response.data.refresh;

        localStorage.setItem("access", access);
        localStorage.setItem("refresh", refresh);
        localStorage.setItem("username", authUsername);

        setToken(access);
        setUsername(authUsername);
        setPassword("");
      }
    } catch (err) {
      const message =
        err.response?.data?.detail ||
        err.response?.data?.error ||
        "Something went wrong. Please check your details.";

      setError(
        typeof message === "string"
          ? message
          : "Please check your details."
      );
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];

    setError("");
    setSuccess("");

    if (!file) return;

    if (file.type !== "application/pdf") {
      setError("Please select a PDF file.");
      e.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError(
        "File size must be less than 10 MB."
      );

      e.target.value = "";
      return;
    }

    setSelectedFile(file);
  };

  const handleUpload = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!selectedFile) {
      setError(
        "Please select a PDF file first."
      );
      return;
    }

    const formData = new FormData();

    formData.append("title", selectedFile.name);
    formData.append("file", selectedFile);

    try {
      setUploading(true);

      await api.post(
        "/documents/",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      setSelectedFile(null);
      e.target.reset();

      setSuccess(
        "Document uploaded successfully."
      );

      await loadDocuments();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Document upload failed. Please try again."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (documentId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this document?"
    );

    if (!confirmed) return;

    try {
      await api.delete(
        `/documents/${documentId}/`
      );

      if (selectedDocument?.id === documentId) {
        setSelectedDocument(null);
        setChatMessages([]);
        setChatSessionId(null);
        setChatMode("general");
      }

      setSuccess(
        "Document deleted successfully."
      );

      await loadDocuments();
      await loadChats();
    } catch (err) {
      setError(
        "Unable to delete this document."
      );
    }
  };

  const handleAskQuestion = async (e) => {
    e.preventDefault();

    if (!question.trim() || asking) return;

    if (
      chatMode === "document" &&
      !selectedDocument
    ) {
      setChatError(
        "Please select a document first."
      );
      return;
    }

    const currentQuestion = question.trim();

    setChatMessages((previous) => [
      ...previous,
      {
        role: "user",
        content: currentQuestion,
      },
    ]);

    setQuestion("");
    setAsking(true);
    setChatError("");

    try {
      const payload = {
        mode: chatMode,
        question: currentQuestion,
      };

      if (chatMode === "document") {
        payload.document_id = selectedDocument.id;
      }

      if (chatSessionId) {
        payload.session_id = chatSessionId;
      }

      const response = await api.post(
        "/chat/",
        payload
      );

      if (response.data.session_id) {
        setChatSessionId(
          response.data.session_id
        );
      }

      setChatMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: response.data.answer,
          sources: response.data.sources || [],
        },
      ]);

      await loadChats();
    } catch (err) {
      setChatError(
        err.response?.data?.error ||
        err.response?.data?.detail ||
        "Unable to get an answer. Please try again."
      );
    } finally {
      setAsking(false);
    }
  };

  const openChat = (chat) => {
    const mode =
      chat.mode ||
      (chat.document ? "document" : "general");

    const documentForChat = chat.document
      ? documents.find(
          (doc) => doc.id === chat.document
        )
      : null;

    if (
      mode === "document" &&
      !documentForChat
    ) {
      setChatError(
        "The document for this conversation was not found."
      );
      return;
    }

    setChatMode(mode);
    setSelectedDocument(documentForChat);
    setChatSessionId(chat.id);

    const messages = (
      chat.messages || []
    ).map((message) => ({
      role: message.role,
      content:
        message.content ||
        message.message ||
        "",
      sources: message.sources || [],
    }));

    setChatMessages(messages);
    setQuestion("");
    setActiveSection("assistant");
    setSidebarOpen(false);
    setChatError("");
  };

  const deleteChat = async (chatId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this conversation?"
    );

    if (!confirmed) return;

    try {
      await api.delete(`/chats/${chatId}/`);

      if (chatSessionId === chatId) {
        setChatSessionId(null);
        setChatMessages([]);
        setQuestion("");
      }

      await loadChats();
    } catch (err) {
      setChatError(
        "Unable to delete this conversation."
      );
    }
  };

  const startNewChat = () => {
    setChatMode("general");
    setSelectedDocument(null);
    setChatMessages([]);
    setChatSessionId(null);
    setQuestion("");
    setChatError("");
    setActiveSection("assistant");
    setSidebarOpen(false);
  };

  const changeChatMode = (mode) => {
    if (mode === chatMode) return;

    setChatMode(mode);
    setChatMessages([]);
    setChatSessionId(null);
    setQuestion("");
    setChatError("");
    setSelectedDocument(null);
  };

  const selectDocumentForChat = (doc) => {
    setChatMode("document");
    setSelectedDocument(doc);
    setChatMessages([]);
    setChatSessionId(null);
    setQuestion("");
    setChatError("");
    setActiveSection("assistant");
  };

  const handleLogout = () => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    localStorage.removeItem("username");

    setToken(null);
    setUsername("");
    setDocuments([]);
    setChatSessions([]);
    setSelectedDocument(null);
    setChatMessages([]);
    setChatSessionId(null);
    setChatMode("general");

    setSuccessMessage("");
    setErrorMessage("");
};

  const navigateTo = (section) => {
    setActiveSection(section);
    setSidebarOpen(false);

    if (section === "dashboard") {
      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    }

    if (section === "documents") {
      document
        .getElementById("documents-section")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    }

    if (section === "assistant") {
      document
        .getElementById("ai-assistant-section")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    }
  };

  const filteredDocuments = documents.filter(
    (doc) =>
      (doc.title || "")
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
  );

  if (!token) {
    return (
      <div className="auth-page">
        <div className="auth-decoration auth-decoration-one" />
        <div className="auth-decoration auth-decoration-two" />

        <div className="auth-card">
          <div className="auth-brand">
            <div className="brand-icon">
              <BrainCircuit size={30} />
            </div>

            <span>IntelliDesk</span>
          </div>

          <div className="auth-heading">
            <p className="eyebrow">
              YOUR PERSONAL AI ASSISTANT
            </p>

            <h1>
              {isRegister
                ? "Create your account"
                : "Welcome back"}
            </h1>

            <p>
              {isRegister
                ? "Create an account to start exploring your documents."
                : "Sign in to continue using IntelliDesk."}
            </p>
          </div>

          {error && (
            <div className="alert alert-error">
              {error}
            </div>
          )}

          {success && (
            <div className="alert alert-success">
              {success}
            </div>
          )}

          <form
            className="auth-form"
            onSubmit={handleAuth}
          >
            <label htmlFor="auth-username">
              Username
            </label>

            <input
              id="auth-username"
              type="text"
              placeholder="Enter your username"
              value={authUsername}
              onChange={(e) =>
                setAuthUsername(e.target.value)
              }
              required
            />

            {isRegister && (
              <>
                <label htmlFor="auth-email">
                  Email address
                </label>

                <input
                  id="auth-email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) =>
                    setEmail(e.target.value)
                  }
                  required
                />
              </>
            )}

            <label htmlFor="auth-password">
              Password
            </label>

            <input
              id="auth-password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
              required
            />

            <button
              className="primary-btn auth-submit"
              type="submit"
            >
              {isRegister
                ? "Create account"
                : "Sign in"}

              <ChevronRight size={18} />
            </button>
          </form>

          <div className="auth-switch">
            {isRegister
              ? "Already have an account?"
              : "Don't have an account?"}

            <button
              type="button"
              onClick={() => {
                setIsRegister(!isRegister);
                setError("");
                setSuccess("");
              }}
            >
              {isRegister
                ? "Sign in"
                : "Create account"}
            </button>
          </div>

          <p className="auth-footer">
            Your personal document and AI workspace.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-layout">
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`sidebar ${
          sidebarOpen ? "sidebar-open" : ""
        }`}
      >
        <div className="sidebar-brand">
          <div className="brand-icon">
            <BrainCircuit size={25} />
          </div>

          <span>IntelliDesk</span>

          <button
            className="sidebar-close"
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-label">
          WORKSPACE
        </div>

        <nav className="sidebar-nav">
          <button
            type="button"
            className={`nav-item ${
              activeSection === "dashboard"
                ? "active"
                : ""
            }`}
            onClick={() =>
              navigateTo("dashboard")
            }
          >
            <LayoutDashboard size={19} />
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            className={`nav-item ${
              activeSection === "documents"
                ? "active"
                : ""
            }`}
            onClick={() =>
              navigateTo("documents")
            }
          >
            <FileText size={19} />
            <span>My Documents</span>

            <span className="nav-count">
              {documents.length}
            </span>
          </button>

          <button
            type="button"
            className={`nav-item ${
              activeSection === "assistant"
                ? "active"
                : ""
            }`}
            onClick={() =>
              navigateTo("assistant")
            }
          >
            <Sparkles size={19} />
            <span>AI Assistant</span>
          </button>
        </nav>

        <div className="sidebar-history-heading">
          <span>RECENT CONVERSATIONS</span>

          <button
            type="button"
            onClick={startNewChat}
            title="New conversation"
          >
            <Plus size={17} />
          </button>
        </div>

        <div className="chat-history-list">
          {loadingChats ? (
            <p className="history-empty">
              Loading conversations...
            </p>
          ) : chatSessions.length === 0 ? (
            <p className="history-empty">
              No conversations yet.
            </p>
          ) : (
            chatSessions.map((chat) => (
              <div
                className={`history-item ${
                  chatSessionId === chat.id
                    ? "history-active"
                    : ""
                }`}
                key={chat.id}
              >
                <button
                  type="button"
                  className="history-open"
                  onClick={() => openChat(chat)}
                  title={chat.title || "Conversation"}
                >
                  {chat.mode === "general" ? (
                    <Bot size={16} />
                  ) : (
                    <FileText size={16} />
                  )}

                  <span>
                    {chat.title ||
                      "New conversation"}
                  </span>
                </button>

                <button
                  type="button"
                  className="history-delete"
                  onClick={() =>
                    deleteChat(chat.id)
                  }
                  title="Delete conversation"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar">
              {username.charAt(0).toUpperCase()}
            </div>

            <div className="user-info">
              <strong>{username}</strong>
              <span>Personal workspace</span>
            </div>
          </div>

          <button
            type="button"
            className="logout-btn"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button
            className="menu-btn"
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>

          <div className="breadcrumb">
            <span>Workspace</span>
            <ChevronRight size={15} />

            <strong>
              {activeSection === "documents"
                ? "My Documents"
                : activeSection === "assistant"
                ? "AI Assistant"
                : "Dashboard"}
            </strong>
          </div>

          <div className="topbar-user">
            <div className="topbar-avatar">
              {username.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="page-content">
          <section
            className="welcome-section"
            id="dashboard-section"
          >
            <div>
              <p className="eyebrow">
                YOUR WORKSPACE
              </p>

              <h1>
                Welcome back, {username} <span>👋</span>
              </h1>

              <p className="welcome-description">
                Your documents and AI assistant,
                ready to explore.
              </p>
            </div>

            <div className="welcome-illustration">
              <div className="illustration-icon">
                <BrainCircuit size={34} />
              </div>

              <div>
                <strong>Think smarter</strong>
                <span>
                  Ask questions and get AI assistance
                </span>
              </div>
            </div>
          </section>

          {error && (
            <div className="alert alert-error">
              {error}

              <button
                type="button"
                onClick={() => setError("")}
              >
                <X size={16} />
              </button>
            </div>
          )}

          {success && (
            <div className="alert alert-success">
              {success}

              <button
                type="button"
                onClick={() => setSuccess("")}
              >
                <X size={16} />
              </button>
            </div>
          )}

          <section className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon stat-blue">
                <FileText size={21} />
              </div>

              <div>
                <span>Total documents</span>
                <strong>{documents.length}</strong>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon stat-green">
                <MessageCircle size={21} />
              </div>

              <div>
                <span>Conversations</span>
                <strong>{chatSessions.length}</strong>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon stat-orange">
                <Sparkles size={21} />
              </div>

              <div>
                <span>AI assistant</span>
                <strong>Ready</strong>
              </div>
            </div>
          </section>

          <section className="upload-section">
            <div className="section-heading">
              <div>
                <h2>Upload a document</h2>
                <p>
                  Add a PDF and start asking questions about it.
                </p>
              </div>

              <div className="section-heading-icon">
                <FileUp size={22} />
              </div>
            </div>

            <form
              className="upload-form"
              onSubmit={handleUpload}
            >
              <label className="upload-area">
                <div className="upload-icon">
                  <Upload size={25} />
                </div>

                <div className="upload-text">
                  <strong>
                    {selectedFile
                      ? selectedFile.name
                      : "Choose a PDF document"}
                  </strong>

                  <span>
                    {selectedFile
                      ? "Ready to upload"
                      : "Click to browse · PDF files · Maximum 10 MB"}
                  </span>
                </div>

                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleFileChange}
                />

                <span className="browse-btn">
                  Browse files
                </span>
              </label>

              <button
                className="primary-btn upload-btn"
                type="submit"
                disabled={!selectedFile || uploading}
              >
                {uploading
                  ? "Uploading..."
                  : "Upload document"}

                <Upload size={17} />
              </button>
            </form>
          </section>

          <section
            className="documents-section"
            id="documents-section"
          >
            <div className="section-heading documents-heading">
              <div>
                <p className="eyebrow">
                  YOUR LIBRARY
                </p>

                <h2>My Documents</h2>

                <p>
                  Manage your uploaded PDFs and explore them with AI.
                </p>
              </div>

              <div className="search-box">
                <Search size={18} />

                <input
                  type="text"
                  placeholder="Search documents..."
                  value={searchTerm}
                  onChange={(e) =>
                    setSearchTerm(e.target.value)
                  }
                />
              </div>
            </div>

            {loading ? (
              <div className="empty-state">
                <div className="empty-icon">
                  <FileText size={28} />
                </div>

                <h3>Loading documents...</h3>
              </div>
            ) : filteredDocuments.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">
                  <FileText size={28} />
                </div>

                <h3>
                  {searchTerm
                    ? "No matching documents"
                    : "No documents yet"}
                </h3>

                <p>
                  {searchTerm
                    ? "Try searching with a different name."
                    : "Upload your first PDF to get started with IntelliDesk."}
                </p>
              </div>
            ) : (
              <div className="document-grid">
                {filteredDocuments.map((doc) => (
                  <article
                    className="document-card"
                    key={doc.id}
                  >
                    <div className="document-card-top">
                      <div className="document-file-icon">
                        <FileText size={24} />
                      </div>

                      <button
                        type="button"
                        className="delete-btn"
                        onClick={() =>
                          handleDelete(doc.id)
                        }
                        title="Delete document"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>

                    <h3 title={doc.title}>
                      {doc.title}
                    </h3>

                    <div className="document-meta">
                      <Clock size={14} />

                      <span>
                        {doc.uploaded_at
                          ? new Date(
                              doc.uploaded_at
                            ).toLocaleDateString()
                          : "Uploaded document"}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="ask-ai-btn"
                      onClick={() =>
                        selectDocumentForChat(doc)
                      }
                    >
                      <Sparkles size={16} />
                      Ask AI
                      <ChevronRight size={16} />
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section
            className="chat-section"
            id="ai-assistant-section"
          >
            <div className="chat-panel">
              <div className="chat-header">
                <div className="chat-header-left">
                  <div className="chat-header-icon">
                    <BrainCircuit size={23} />
                  </div>

                  <div>
                    <h2>AI Assistant</h2>

                    <p>
                      {chatMode === "document"
                        ? selectedDocument
                          ? `Currently viewing: ${selectedDocument.title}`
                          : "Choose a document to start Document Mode"
                        : "Ask anything and get help from IntelliDesk"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  className="new-chat-btn"
                  onClick={startNewChat}
                >
                  <Plus size={16} />
                  New chat
                </button>
              </div>

              <div className="chat-mode-selector">
                <button
                  type="button"
                  className={
                    chatMode === "document"
                      ? "chat-mode-btn active"
                      : "chat-mode-btn"
                  }
                  onClick={() =>
                    changeChatMode("document")
                  }
                >
                  <FileText size={17} />
                  Document Mode
                </button>

                <button
                  type="button"
                  className={
                    chatMode === "general"
                      ? "chat-mode-btn active"
                      : "chat-mode-btn"
                  }
                  onClick={() =>
                    changeChatMode("general")
                  }
                >
                  <Bot size={17} />
                  General AI Mode
                </button>
              </div>

              {chatError && (
                <div className="alert alert-error chat-alert">
                  {chatError}

                  <button
                    type="button"
                    onClick={() => setChatError("")}
                  >
                    <X size={16} />
                  </button>
                </div>
              )}

              {chatMode === "document" &&
              !selectedDocument ? (
                <div className="chat-empty">
                  <div className="chat-empty-icon">
                    <FileText size={34} />
                  </div>

                  <h3>Document assistant</h3>

                  <p>
                    Select a PDF from My Documents and click Ask AI
                    to start a document-based conversation.
                  </p>

                  <button
                    type="button"
                    className="primary-btn"
                    onClick={() =>
                      navigateTo("documents")
                    }
                  >
                    Browse documents
                    <ChevronRight size={17} />
                  </button>
                </div>
              ) : (
                <>
                  <div className="chat-messages">
                    {chatMessages.length === 0 && (
                      <div className="chat-welcome">
                        <div className="chat-welcome-icon">
                          <Sparkles size={23} />
                        </div>

                        <h3>
                          {chatMode === "general"
                            ? "How can I help you today?"
                            : "What would you like to know?"}
                        </h3>

                        <p>
                          {chatMode === "general"
                            ? "Ask questions, learn concepts, get explanations, or discuss any topic."
                            : (
                              <>
                                Ask a question about{" "}
                                <strong>
                                  {selectedDocument?.title}
                                </strong>
                                . I'll use the document to find an answer.
                              </>
                            )}
                        </p>
                      </div>
                    )}

                    {chatMessages.map((message, index) => {
                      const isUser = message.role === "user";

                      return (
                        <div
                          className={`chat-message ${
                            isUser ? "user" : "assistant"
                          }`}
                          key={`${index}-${message.role}`}
                        >
                          <div className="message-avatar">
                            {isUser ? (
                              <User size={17} />
                            ) : (
                              <BrainCircuit size={17} />
                            )}
                          </div>

                          <div className="message-content">
                            <span className="message-author">
                              {isUser ? "You" : "IntelliDesk"}
                            </span>

                            <p>{message.content}</p>

                            {!isUser &&
                              message.sources?.length > 0 && (
                                <div className="source-section">
                                  <strong>Sources</strong>

                                  {message.sources.map(
                                    (source, sourceIndex) => (
                                      <div
                                        className="source-card"
                                        key={sourceIndex}
                                      >
                                        <span>
                                          Page{" "}
                                          {source.page ?? "N/A"}
                                        </span>

                                        <p>{source.text}</p>
                                      </div>
                                    )
                                  )}
                                </div>
                              )}
                          </div>
                        </div>
                      );
                    })}

                    {asking && (
                      <div className="chat-message assistant">
                        <div className="message-avatar">
                          <BrainCircuit size={17} />
                        </div>

                        <div className="message-content">
                          <span className="message-author">
                            IntelliDesk
                          </span>

                          <div className="typing-indicator">
                            <span />
                            <span />
                            <span />
                            <small>Thinking...</small>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <form
                    className="chat-input-area"
                    onSubmit={handleAskQuestion}
                  >
                    <input
                      type="text"
                      placeholder={
                        chatMode === "general"
                          ? "Ask me anything..."
                          : "Ask something about this document..."
                      }
                      value={question}
                      onChange={(e) =>
                        setQuestion(e.target.value)
                      }
                      disabled={asking}
                    />

                    <button
                      type="submit"
                      className="send-btn"
                      disabled={
                        !question.trim() || asking
                      }
                      aria-label="Send question"
                    >
                      <Send size={18} />
                    </button>
                  </form>

                  <p className="chat-disclaimer">
                    {chatMode === "general"
                      ? "General AI answers are generated by Gemma 2 using Ollama."
                      : "IntelliDesk answers using the selected document's content."}
                  </p>
                </>
              )}
            </div>
          </section>

          <footer className="page-footer">
            <span>IntelliDesk</span>
            <span>
              AI-powered document and general AI workspace
            </span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;
