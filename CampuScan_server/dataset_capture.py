import cv2
import os

# ============== SETTINGS ==============
person_name = input("Enter person name: ").strip()

dataset_path = f"dataset/{person_name}"
os.makedirs(dataset_path, exist_ok=True)

face_cascade = cv2.CascadeClassifier("haarcascade_frontalface_default.xml")

cap = cv2.VideoCapture(0)
count = 0

print("\n>>> Press SPACE to capture image")
print(">>> Press ESC to exit\n")

while True:
    ret, frame = cap.read()
    if not ret:
        break

    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

    # Detect faces
    faces = face_cascade.detectMultiScale(gray, 1.3, 5)

    # Draw rectangles (visual feedback)
    for (x, y, w, h) in faces:
        cv2.rectangle(frame, (x, y), (x + w, y + h), (0, 255, 0), 2)

    cv2.imshow("Dataset Capture", frame)

    k = cv2.waitKey(1) & 0xFF

    # ESC to exit
    if k == 27:
        break

    # SPACE to capture
    if k == 32 and len(faces) > 0:
        (x, y, w, h) = faces[0]

        # Crop the face only
        face_img = gray[y:y+h, x:x+w]
        face_img = cv2.resize(face_img, (200, 200))

        img_path = f"{dataset_path}/{count}.jpg"
        cv2.imwrite(img_path, face_img)

        print(f"[SAVED] {img_path}")
        count += 1

    # Stop after 65 images
    if count >= 65:
        break

cap.release()
cv2.destroyAllWindows()
print("\nDone! Dataset ready.")
