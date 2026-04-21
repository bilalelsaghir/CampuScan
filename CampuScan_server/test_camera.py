import cv2

# =========================
# Load trained model
# =========================
recognizer = cv2.face.LBPHFaceRecognizer_create()
recognizer.read("trainer.yml")

# =========================
# Load labels (0,bilal)
# =========================
labels = {}
with open("labels.txt", "r", encoding="utf-8") as f:
    for line in f:
        if not line.strip():
            continue
        label, name = line.strip().split(",")
        labels[int(label)] = name

print("Loaded labels:", labels)

# =========================
# Face detector
# =========================
face_cascade = cv2.CascadeClassifier(
    cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
)

# =========================
# Thresholds (FINAL)
# =========================
ACCEPT_MIN = 25
ACCEPT_MAX = 65
WARN_MAX   = 80

# =========================
# Camera
# =========================
cap = cv2.VideoCapture(0)

while True:
    ret, frame = cap.read()
    if not ret:
        break

    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    faces = face_cascade.detectMultiScale(gray, 1.3, 5)

    for (x, y, w, h) in faces:
        face_img = gray[y:y+h, x:x+w]
        face_img = cv2.resize(face_img, (200, 200))

        label, confidence = recognizer.predict(face_img)
        name = labels.get(label, "Unknown")

        # =========================
        # Decision logic
        # =========================
        if ACCEPT_MIN <= confidence <= ACCEPT_MAX:
            status = "ACCEPTED"
            color = (0, 255, 0)      # أخضر
        elif confidence <= WARN_MAX:
            status = "WEAK"
            color = (0, 255, 255)    # أصفر
        else:
            status = "REJECTED"
            color = (0, 0, 255)      # أحمر

        text = f"{name} | {confidence:.0f} | {status}"

        cv2.rectangle(frame, (x, y), (x+w, y+h), color, 2)
        cv2.putText(
            frame,
            text,
            (x, y - 10),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.8,
            color,
            2
        )

    cv2.imshow("Face Recognition Test (FINAL)", frame)

    if cv2.waitKey(1) & 0xFF == ord("q"):
        break

cap.release()
cv2.destroyAllWindows()
