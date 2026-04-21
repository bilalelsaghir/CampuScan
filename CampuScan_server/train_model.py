import cv2
import os
import numpy as np

# ===============================
# SETTINGS
# ===============================
DATASET_DIR = "dataset"
TRAINER_PATH = "trainer.yml"
LABELS_PATH = "labels.txt"

face_cascade = cv2.CascadeClassifier("haarcascade_frontalface_default.xml")


def get_images_and_labels(dataset_dir):
    faces = []
    labels = []
    label_map = {}
    current_id = 0

    # Loop over each folder -> person
    for person_name in os.listdir(dataset_dir):
        person_folder = os.path.join(dataset_dir, person_name)
        if not os.path.isdir(person_folder):
            continue

        print(f"[INFO] Processing: {person_name}")

        # Assign ID
        person_id = current_id
        label_map[person_id] = person_name
        current_id += 1

        # Loop over person images
        for img_name in os.listdir(person_folder):
            if not img_name.lower().endswith(("jpg", "png", "jpeg")):
                continue

            img_path = os.path.join(person_folder, img_name)
            img = cv2.imread(img_path, cv2.IMREAD_GRAYSCALE)

            if img is None:
                print(f"[WARN] Failed reading: {img_path}")
                continue

            # Detect face
            detected = face_cascade.detectMultiScale(img, 1.2, 5)

            if len(detected) == 0:
                print(f"[WARN] No face in: {img_path}")
                continue

            x, y, w, h = detected[0]
            face = img[y:y+h, x:x+w]

            # Resize face to stable size
            face = cv2.resize(face, (200, 200))

            faces.append(face)
            labels.append(person_id)

    print(f"[INFO] Total valid faces: {len(faces)}")
    return faces, np.array(labels), label_map


def main():
    if not os.path.exists(DATASET_DIR):
        print("[ERROR] dataset folder missing!")
        return

    print("[INFO] Loading dataset...")
    faces, labels, label_map = get_images_and_labels(DATASET_DIR)

    if len(faces) == 0:
        print("[ERROR] No valid training data found!")
        return

    print("[INFO] Training LBPH model...")
    recognizer = cv2.face.LBPHFaceRecognizer_create(
        radius=1,
        neighbors=8,
        grid_x=8,
        grid_y=8
    )

    recognizer.train(faces, labels)
    recognizer.write(TRAINER_PATH)

    print(f"[INFO] Model saved: {TRAINER_PATH}")

    # Save label map
    with open(LABELS_PATH, "w", encoding="utf-8") as f:
        for id_, name in label_map.items():
            f.write(f"{id_},{name}\n")

    print(f"[INFO] Labels saved: {LABELS_PATH}")
    print("🎉 Training Complete!")


if __name__ == "__main__":
    main()
