#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

#define RED_PIN   14
#define GREEN_PIN 13
#define BLUE_PIN  5
#define BUZZER_PIN 0

LiquidCrystal_I2C lcd(0x27, 16, 2);

const char* ssid = "iPhone";
const char* password = "400050000";

const char* serverHost = "172.20.10.4";
const int serverPort = 5000;

void setRGB(bool r, bool g, bool b) {
  digitalWrite(RED_PIN,   r ? HIGH : LOW);
  digitalWrite(GREEN_PIN, g ? HIGH : LOW);
  digitalWrite(BLUE_PIN,  b ? HIGH : LOW);
}

void beep(int ms) {
  digitalWrite(BUZZER_PIN, HIGH);
  delay(ms);
  digitalWrite(BUZZER_PIN, LOW);
}

void resetVendor(WiFiClient &client) {
  HTTPClient http;
  http.begin(client, "http://" + String(serverHost) + ":" + String(serverPort) + "/vendor/reset");
  http.GET();
  http.end();
}

void show(const char* l1, const char* l2) {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print(l1);
  lcd.setCursor(0, 1);
  lcd.print(l2);
}

void setup() {
  Serial.begin(115200);

  pinMode(RED_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(BLUE_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);

  Wire.begin(4, 2);
  lcd.init();
  lcd.backlight();

  show("CampusScan", "Booting...");
  delay(1500);

  WiFi.begin(ssid, password);
  show("Connecting...", ssid);

  while (WiFi.status() != WL_CONNECTED) {
    delay(300);
  }

  show(" welcome to ", "CampuScan");
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) return;

  WiFiClient client;
  HTTPClient http;

  String url = "http://" + String(serverHost) + ":" + String(serverPort) + "/vendor";
  http.begin(client, url);

  int code = http.GET();
  if (code < 0) return;

  String payload = http.getString();
  payload.trim();

  Serial.println("Vendor State: " + payload);

  if (payload == "checkin_student") {
    show("Student IN", "Welcome");
    setRGB(false, true, false);
    beep(120);
    resetVendor(client);
  }

  else if (payload == "checkout_student") {
    show("Student OUT", "Goodbye");
    setRGB(false, true, false);
    beep(200);
    resetVendor(client);
  }

  else if (payload == "checkin_teacher") {
    show("Teacher IN", "Welcome");
    setRGB(false, false, true);
    beep(120);
    resetVendor(client);
  }

  else if (payload == "checkout_teacher") {
    show("Teacher OUT", "Goodbye");
    setRGB(false, false, true);
    beep(200);
    resetVendor(client);
  }

  else if (payload == "no_class") {
    show("No Class", "Try Later");
    setRGB(true, true, false);
    beep(150);
    resetVendor(client);
  }

  else if (payload == "fail") {
    show("Access Denied", "");
    setRGB(true, false, false);
    beep(400);
    resetVendor(client);
  }

  else {
    show("CampuScan", "Waiting...");
    setRGB(true, true, true);
  }

  http.end();
  delay(800);
}
