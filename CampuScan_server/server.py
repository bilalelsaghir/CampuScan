from flask import Flask, request, jsonify
import cv2
import numpy as np
import mysql.connector
import os
from datetime import datetime

app = Flask(__name__)


# FACE RECOGNIZER

recognizer = cv2.face.LBPHFaceRecognizer_create()
recognizer.read("trainer.yml")

labels_map = {}
with open("labels.txt", "r", encoding="utf-8") as f:
    for line in f:
        if not line.strip():
            continue
        label, name = line.strip().split(",")
        labels_map[int(label)] = name

print("Labels Loaded:", labels_map)

face_cascade = cv2.CascadeClassifier("haarcascade_frontalface_default.xml")

LOGS_DIR = "logs"
os.makedirs(LOGS_DIR, exist_ok=True)


# DATABASE

def db():
    return mysql.connector.connect(
        host="localhost",
        user="root",
        password="",
        database="campuscan"
    )

vendor_status = "wait"


# VERIFY ENDPOINT

@app.route("/verify", methods=["POST"])
def verify():
    global vendor_status

    uid = request.args.get("uid")
    print("🔑 UID:", uid)

    raw_img = request.data
    if len(raw_img) < 800:
        vendor_status = "fail"
        return jsonify({"status": "error", "msg": "invalid_image"})

    # Decode image
    nparr = np.frombuffer(raw_img, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_GRAYSCALE)

    # Detect face
    faces = face_cascade.detectMultiScale(img, 1.2, 5)
    if len(faces) == 0:
        print("❌ No face detected")
        vendor_status = "fail"
        return jsonify({"status": "error", "msg": "no_face"})

    # Take first face
    x, y, w, h = faces[0]
    face_roi = img[y:y+h, x:x+w]
    face_roi = cv2.resize(face_roi, (200, 200))

    # Predict
    label_id, confidence = recognizer.predict(face_roi)
    name = labels_map.get(label_id, "Unknown")

    print(f"🙂 Recognized: {name} | Confidence: {confidence}")

    # Save snapshot
    filename = f"{uid}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.jpg"
    cv2.imwrite(os.path.join(LOGS_DIR, filename), img)

    # CONFIDENCE DECISION LOGIC

    ACCEPT_MIN = 25
    ACCEPT_MAX = 70
    WARN_MAX   = 80

    if ACCEPT_MIN <= confidence <= ACCEPT_MAX:
        print("✅ Face ACCEPTED")

    elif confidence <= WARN_MAX:
        print("⚠ Face WEAK - Try again")
        vendor_status = "fail"
        return jsonify({
            "status": "error",
            "msg": "face_weak_try_again",
            "confidence": float(confidence)
        })

    else:
        print("❌ Face REJECTED")
        vendor_status = "fail"
        return jsonify({
            "status": "error",
            "msg": "face_rejected",
            "confidence": float(confidence)
        })


    # DATABASE USER CHECK

    conn = db()
    cur = conn.cursor(dictionary=True)

    cur.execute("SELECT * FROM users WHERE nfc_uid = %s", (uid,))
    user = cur.fetchone()

    if not user:
        print("❌ UID Not Found")
        vendor_status = "fail"
        conn.close()
        return jsonify({"status": "error", "msg": "unknown_uid"})

    # ===================== 🔐 NEW SECURITY CHECK =====================
    # Ensure the recognized face belongs to the NFC card owner
    if name != user["full_name"]:
        print("🚫 Face does not match NFC owner")
        vendor_status = "fail"
        conn.close()
        return jsonify({
            "status": "error",
            "msg": "face_nfc_mismatch"
        })
    # ================================================================

    user_id = user["user_id"]
    role = user["role"]

    now = datetime.now()

    day_map = {
        "Mon": "M",
        "Tue": "T",
        "Wed": "W",
        "Thu": "R",
        "Fri": "F",
        "Sat": "S",
        "Sun": "U"
    }

    today = day_map[now.strftime("%a")]
    time_now = now.time()

    print("📅 TODAY:", today)
    print("⏰ TIME:", time_now)


    # CLASS CHECK

    sql_teacher = """
        SELECT * FROM classes
        WHERE teacher_user_id=%s AND days LIKE %s
        AND %s BETWEEN start_time AND end_time
    """

    sql_student = """
        SELECT c.* FROM classes c
        JOIN enrollments e ON e.class_id=c.class_id
        WHERE e.student_user_id=%s AND days LIKE %s
        AND %s BETWEEN start_time AND end_time
    """

    cur.execute(
        sql_teacher if role == "teacher" else sql_student,
        (user_id, f"%{today}%", time_now)
    )

    class_row = cur.fetchone()

    if not class_row:
        print("⏰ No class now")
        vendor_status = "no_class"
        conn.close()
        return jsonify({"status": "error", "msg": "no_class"})

    class_id = class_row["class_id"]


    # CHECK-IN / CHECK-OUT

    cur.execute("""
        SELECT * FROM attendance
        WHERE user_id=%s AND class_id=%s AND check_out IS NULL
    """, (user_id, class_id))

    record = cur.fetchone()

    if record:
        # CHECK OUT
        cur.execute(
            "UPDATE attendance SET check_out=%s WHERE attendance_id=%s",
            (now, record["attendance_id"])
        )
        conn.commit()
        vendor_status = "checkout_teacher" if role == "teacher" else "checkout_student"
        print("🚪 CHECK-OUT")

    else:
        # CHECK IN
        cur.execute("""
            INSERT INTO attendance (user_id, class_id, check_in, face_verified, match_score)
            VALUES (%s, %s, %s, %s, %s)
        """, (user_id, class_id, now, True, confidence))
        conn.commit()
        vendor_status = "checkin_teacher" if role == "teacher" else "checkin_student"
        print("✅ CHECK-IN")

    conn.close()

    return jsonify({
        "status": "success",
        "name": name,
        "confidence": float(confidence),
        "event": vendor_status
    })


# VENDOR ENDPOINTS

@app.route("/vendor", methods=["GET"])
def vendor():
    return vendor_status


@app.route("/vendor/reset", methods=["GET"])
def vendor_reset():
    global vendor_status
    vendor_status = "wait"
    return "ok"


# RUN

if __name__ == "__main__":
    print("🔥 CampuScan Server Running...")
    app.run(host="0.0.0.0", port=5000)
