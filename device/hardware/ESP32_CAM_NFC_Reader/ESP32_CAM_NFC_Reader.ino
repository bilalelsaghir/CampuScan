#include "esp_camera.h"
#include <WiFi.h>
#include <HTTPClient.h>
#include <SPI.h>
#include <MFRC522.h>

// ======================= WIFI CONFIG =======================
const char* ssid     = "iPhone";
const char* password = "400050000";

// غيّر الـ IP حسب IP السيرفر عندك
const char* serverIP = "172.20.10.4";
const int   serverPort = 5000;

// ======================= RC522 PINS ========================
// توصيل RC522 مع ESP32-CAM (Ai Thinker):
// SDA  -> IO15
// SCK  -> IO14
// MOSI -> IO13
// MISO -> IO12
// RST  -> IO2
#define RST_PIN   2
#define SS_PIN    15

MFRC522 rfid(SS_PIN, RST_PIN);

// ======================= CAMERA PINS =======================
#define PWDN_GPIO_NUM     32
#define RESET_GPIO_NUM    -1
#define XCLK_GPIO_NUM      0
#define SIOD_GPIO_NUM     26
#define SIOC_GPIO_NUM     27

#define Y9_GPIO_NUM       35
#define Y8_GPIO_NUM       34
#define Y7_GPIO_NUM       39
#define Y6_GPIO_NUM       36
#define Y5_GPIO_NUM       21
#define Y4_GPIO_NUM       19
#define Y3_GPIO_NUM       18
#define Y2_GPIO_NUM        5

#define VSYNC_GPIO_NUM    25
#define HREF_GPIO_NUM     23
#define PCLK_GPIO_NUM     22

// ======================= CAMERA INIT =======================
bool initCamera() {
  camera_config_t config;
  config.ledc_channel = LEDC_CHANNEL_0;
  config.ledc_timer   = LEDC_TIMER_0;
  config.pin_d0       = Y2_GPIO_NUM;
  config.pin_d1       = Y3_GPIO_NUM;
  config.pin_d2       = Y4_GPIO_NUM;
  config.pin_d3       = Y5_GPIO_NUM;
  config.pin_d4       = Y6_GPIO_NUM;
  config.pin_d5       = Y7_GPIO_NUM;
  config.pin_d6       = Y8_GPIO_NUM;
  config.pin_d7       = Y9_GPIO_NUM;
  config.pin_xclk     = XCLK_GPIO_NUM;
  config.pin_pclk     = PCLK_GPIO_NUM;
  config.pin_vsync    = VSYNC_GPIO_NUM;
  config.pin_href     = HREF_GPIO_NUM;
  config.pin_sccb_sda = SIOD_GPIO_NUM;
  config.pin_sccb_scl = SIOC_GPIO_NUM;
  config.pin_pwdn     = PWDN_GPIO_NUM;
  config.pin_reset    = RESET_GPIO_NUM;
  config.xclk_freq_hz = 20000000;
  config.pixel_format = PIXFORMAT_JPEG;

  if (psramFound()) {
    config.frame_size   = FRAMESIZE_VGA;  // 640x480
    config.jpeg_quality = 12;             // 0–63 (أصغر = أفضل)
    config.fb_count     = 2;
  } else {
    config.frame_size   = FRAMESIZE_QVGA; // 320x240
    config.jpeg_quality = 15;
    config.fb_count     = 1;
  }

  esp_err_t err = esp_camera_init(&config);
  if (err != ESP_OK) {
    Serial.printf("❌ Camera init failed with error 0x%x\n", err);
    return false;
  }

  Serial.println("📸 Camera initialized successfully");
  return true;
}

// ======================= WIFI INIT =========================
void connectWiFi() {
  Serial.printf("🌐 Connecting to WiFi: %s\n", ssid);
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 30) {
    delay(500);
    Serial.print(".");
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n✅ WiFi connected!");
    Serial.print("IP Address: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("\n❌ WiFi connection failed!");
  }
}

// ======================= RFID UID READ =====================
String readCardUID() {
  // لا يوجد بطاقة جديدة
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) {
    return "";
  }

  String uidString = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    // إضافة صفر قبل الأرقام الصغيرة (مثل 0A, 0F ...)
    if (rfid.uid.uidByte[i] < 0x10) {
      uidString += "0";
    }
    uidString += String(rfid.uid.uidByte[i], HEX);
  }

  uidString.toUpperCase();

  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();

  Serial.print("🎫 Card UID: ");
  Serial.println(uidString);

  return uidString;
}

// ======================= SETUP =============================
void setup() {
  Serial.begin(115200);
  delay(1000);
  Serial.println("\n=== ESP32-CAM + RC522 Attendance Unit Started ===");

  // كاميرا
  if (!initCamera()) {
    Serial.println("Camera init failed, rebooting...");
    delay(3000);
    ESP.restart();
  }

  // واي فاي
  connectWiFi();

  // SPI + RC522
  // VSPI: SCK=14, MISO=12, MOSI=13, SS=15
  SPI.begin(14, 12, 13, 15);
  rfid.PCD_Init();
  Serial.println("📡 RC522 initialized");

  Serial.println("Ready. Please tap a card...");
}

// ======================= MAIN LOOP =========================
void loop() {
  // تأكد إن WiFi شغّال، لو قطع يرجع يتصل
  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
  }

  String uid = readCardUID();
  if (uid == "") {
    delay(100);
    return;
  }

  // ========== التقاط الصورة ==========
  Serial.println("📸 Capturing image...");
  camera_fb_t *fb = esp_camera_fb_get();
  if (!fb) {
    Serial.println("❌ Failed to capture image!");
    delay(1000);
    return;
  }

  Serial.print("🧾 Image size (bytes): ");
  Serial.println(fb->len);

  // ========== تجهيز HTTP ==========
  if (WiFi.status() == WL_CONNECTED) {
    WiFiClient client;
    HTTPClient http;

    String url = "http://" + String(serverIP) + ":" + String(serverPort) + "/verify?uid=" + uid;
    Serial.print("🔗 POST URL: ");
    Serial.println(url);

    http.begin(client, url);
    http.addHeader("Content-Type", "application/octet-stream");

    int httpCode = http.POST(fb->buf, fb->len);

    Serial.print("📡 HTTP Response code: ");
    Serial.println(httpCode);

    if (httpCode > 0) {
      String payload = http.getString();
      Serial.print("📥 Server response: ");
      Serial.println(payload);
    } else {
      Serial.println("❌ Error sending POST request");
    }

    http.end();
  } else {
    Serial.println("⚠ WiFi not connected, cannot send image!");
  }

  // لازم نرجع الـ frame buffer
  esp_camera_fb_return(fb);

  // تأخير بسيط لحتى ما يكرر القراءة على نفس البطاقة كل ثانية
  delay(3000);
}