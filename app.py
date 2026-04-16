from flask import Flask, render_template, request, jsonify

app = Flask(__name__)

# Very basic rule-based logic
CRITICAL_SYMPTOMS = ["chest pain", "breathing", "unconscious", "blood", "severe", "heart", "stroke", "faint", "seizure", "choking"]

SYMPTOMS_MAP = {
    "fever": {"condition": "Viral Infection / Flu", "meds": "Paracetamol", "doc": "General Physician"},
    "cough": {"condition": "Cold or Respiratory issue", "meds": "Cough syrup", "doc": "General Physician / Pulmonologist"},
    "headache": {"condition": "Stress / Migraine / Tension", "meds": "Ibuprofen / Aspirin", "doc": "General Physician / Neurologist"},
    "skin": {"condition": "Dermatitis / Allergy", "meds": "Antihistamines", "doc": "Dermatologist"},
    "rash": {"condition": "Allergy or Infection", "meds": "Hydrocortisone cream", "doc": "Dermatologist"},
    "stomach": {"condition": "Gastritis / Food Poisoning", "meds": "Antacids", "doc": "Gastroenterologist"},
    "nausea": {"condition": "Gastric issue", "meds": "Anti-emetics", "doc": "General Physician"},
    "vomit": {"condition": "Food Poisoning / Infection", "meds": "Oral Rehydration Salts (ORS)", "doc": "General Physician"},
    "eye": {"condition": "Conjunctivitis / Strain", "meds": "Eye drops", "doc": "Ophthalmologist"},
    "muscle": {"condition": "Strain / Fatigue", "meds": "Muscle relaxants / Pain relief spray", "doc": "Orthopedist / Physiotherapist"},
    "tooth": {"condition": "Cavity / Infection", "meds": "Painkillers", "doc": "Dentist"}
}

def analyze_symptoms(text):
    text = text.lower()
    
    # Check for critical symptoms
    for symp in CRITICAL_SYMPTOMS:
        if symp in text:
            return {
                "severity": "High",
                "condition": "Unknown, Potentially Critical",
                "message": "⚠️ CRITICAL: Seek immediate emergency medical help or call an ambulance.",
                "action": "Go to the Emergency Room immediately.",
                "meds": "None. Do not self-medicate.",
                "doc": "Emergency Medicine / Immediate Care",
                "tips": ["Do not exert yourself.", "Keep calm.", "Have someone accompany you to the hospital."]
            }

    # Match standard symptoms
    found_symptoms = []
    for key in SYMPTOMS_MAP.keys():
        if key in text:
            found_symptoms.append(key)
            
    if not found_symptoms:
        return {
            "severity": "Unknown",
            "condition": "Analysis required by a professional",
            "message": "I couldn't identify specific symptoms from your message. Could you please specify them clearly? (e.g., fever, headache, stomach ache).",
            "action": "Consult a doctor for accurate diagnosis.",
            "meds": "N/A",
            "doc": "General Physician",
            "tips": ["Stay hydrated.", "Rest well.", "Monitor your symptoms."]
        }
        
    # Aggregate data for matched symptoms
    severity = "Low" if len(found_symptoms) <= 2 else "Medium"
    conditions = set([SYMPTOMS_MAP[s]["condition"] for s in found_symptoms])
    meds = set([SYMPTOMS_MAP[s]["meds"] for s in found_symptoms])
    docs = set([SYMPTOMS_MAP[s]["doc"] for s in found_symptoms])
    
    return {
        "severity": severity,
        "condition": ", ".join(conditions),
        "message": "Based on your symptoms, I have generated a preliminary assessment.",
        "action": "Rest and monitor symptoms. Visit a doctor if symptoms persist.",
        "meds": ", ".join(meds) + " (Consult doctor before taking any medication)",
        "doc": ", ".join(docs),
        "tips": ["Drink plenty of water.", "Get adequate sleep.", "Eat light, easily digestible food.", "Avoid stressful activities."]
    }

@app.after_request
def add_header(r):
    r.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
    r.headers["Pragma"] = "no-cache"
    r.headers["Expires"] = "0"
    r.headers['Cache-Control'] = 'public, max-age=0'
    return r

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/chat', methods=['POST'])
def chat():
    data = request.get_json()
    message = data.get('message', '')
    
    if not message:
        return jsonify({"error": "Empty message"}), 400
        
    analysis = analyze_symptoms(message)
    return jsonify(analysis)

if __name__ == '__main__':
    app.run(debug=True, port=5000)
