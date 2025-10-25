from flask import Flask, request, jsonify
from flask_cors import CORS, cross_origin
import torch
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
from sentence_transformers import SentenceTransformer
import faiss
import pickle

app = Flask(__name__)

# ✅ Enable CORS for all origins (dev-safe, restrict for prod as needed)
CORS(app, resources={r"/*": {"origins": "*"}})

# ---------------------------
# Load cached model files
# ---------------------------
FAISS_INDEX_FILE = "book_index.faiss"
CHUNKS_FILE = "book_chunks.pkl"

# Load chunks
with open(CHUNKS_FILE, "rb") as f:
    chunks = pickle.load(f)

# Load FAISS index
index = faiss.read_index(FAISS_INDEX_FILE)

# Load models
embedder = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")
device = "cuda" if torch.cuda.is_available() else "cpu"
model_name = "google/flan-t5-small"
tokenizer = AutoTokenizer.from_pretrained(model_name)
model = AutoModelForSeq2SeqLM.from_pretrained(model_name).to(device)

print(f"✅ RAG Model loaded on {device}")

# ---------------------------
# Retrieval + QA Functions
# ---------------------------
def retrieve_context(question, k=3):
    q_emb = embedder.encode([question], convert_to_numpy=True)
    distances, indices = index.search(q_emb, k)
    return [chunks[i] for i in indices[0]]

def generate_answer(question):
    context = " ".join(retrieve_context(question, k=3))

    prompt = f"""You are an expert in Operating Systems. Use ONLY the given context to answer concisely and clearly.
If the answer isn't in the context, reply: "I don't have enough information to answer that."

Context:
{context}

Question:
{question}

Answer:"""

    inputs = tokenizer(prompt, return_tensors="pt", truncation=True, max_length=512).to(device)

    outputs = model.generate(
        **inputs,
        max_new_tokens=200,
        num_beams=4,
        early_stopping=True
    )

    answer = tokenizer.decode(outputs[0], skip_special_tokens=True)
    return answer, context

# ---------------------------
# API Endpoints
# ---------------------------

@app.route("/", methods=['GET'])
def root():
    return "RAG API running.", 200

@app.route("/favicon.ico", methods=['GET'])
def favicon():
    return "", 204

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'healthy', 'device': device}), 200

@app.route('/ask', methods=['POST'])
@cross_origin()  # Extra -- for fine-grained control if needed
def ask_question():
    try:
        data = request.json
        question = data.get('question', '')

        if not question:
            return jsonify({'error': 'Question is required'}), 400

        answer, context = generate_answer(question)

        return jsonify({
            'question': question,
            'answer': answer,
            'context_preview': context[:400]
        }), 200

    except Exception as e:
        print("Exception in /ask:", str(e))
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    print("🚀 Starting Flask RAG API...")
    app.run(host='0.0.0.0', port=5000, debug=True)
