# Chat with your PDF

Upload a document, ask questions, and get answers drawn from it. If the answer isn't in the retrieved text, the app is instructed to say "Not in your notes."

## Features

- Upload a PDF (up to 20 MB) by clicking or dragging it in
- Ask as many questions as you like
- See the parts of the PDF each answer was based on
- Embeddings are computed on your own server

## How it works

This is a small RAG (retrieval-augmented generation) app.

| Step | What happens | Tool |
|---|---|---|
| Read | Extract the text from the PDF | `unpdf` |
| Cut | Split the text into overlapping chunks | plain JavaScript |
| Store | Turn each chunk into an embedding, kept in memory | `all-MiniLM-L6-v2` |
| Search | Find the 4 chunks closest to the question | cosine distance |
| Ask | Send those chunks and the question to the model | Groq, `openai/gpt-oss-20b` |

## Getting started

### Requirements

- Node.js 20.11 or newer
- A [Groq API key](https://console.groq.com/keys)

### Installation

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd <your-repo>
npm install
```

Create a `.env` file in the project root:

```
GROQ_API_KEY=your_key_here
```

Start the server:

```bash
node --env-file=.env server.js
```

Open http://localhost:3000. The embedding model downloads on first use, so the first upload takes longer.

## Project structure

```
.
├── server.js      # Express server and RAG pipeline
├── public/        # Web interface
├── package.json
└── .env           # Your API key (do not commit)
```

## Limitations

- Scanned or image-only PDFs won't work, as there is no OCR
- Uploaded PDFs are held in memory (up to 20) and lost on restart
- Only a few chunks are sent per question, so whole-document summaries will be incomplete
- The retrieved text and your question are sent to Groq
- Answers can be wrong, so check them against the shown sources
