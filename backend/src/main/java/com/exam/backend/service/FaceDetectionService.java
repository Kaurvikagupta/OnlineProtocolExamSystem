package com.exam.backend.service;

import org.bytedeco.javacpp.Loader;
import org.bytedeco.opencv.opencv_java;
import org.bytedeco.opencv.opencv_core.*;
import org.bytedeco.opencv.opencv_objdetect.CascadeClassifier;
import static org.bytedeco.opencv.global.opencv_imgcodecs.*;
import static org.bytedeco.opencv.global.opencv_imgproc.*;
import org.springframework.stereotype.Service;

import jakarta.annotation.PostConstruct;
import java.io.*;
import java.nio.file.*;
import java.util.Base64;

@Service
public class FaceDetectionService {

    private CascadeClassifier faceDetector;
    private boolean initialized = false;

    @PostConstruct
    public void init() {
        try {
            System.out.println("=== FaceDetectionService Initialization ===");

            // Load native OpenCV libraries
            Loader.load(opencv_java.class);
            System.out.println("OpenCV native libraries loaded successfully.");

            // Extract Haar Cascade from resources to temp file
            InputStream is = getClass().getResourceAsStream("/haarcascade_frontalface_default.xml");
            if (is == null) {
                System.err.println("ERROR: haarcascade_frontalface_default.xml not found in resources!");
                return;
            }

            Path tempFile = Files.createTempFile("haarcascade", ".xml");
            Files.copy(is, tempFile, StandardCopyOption.REPLACE_EXISTING);
            is.close();

            System.out.println("Haar Cascade extracted to: " + tempFile.toString());

            faceDetector = new CascadeClassifier(tempFile.toString());

            if (faceDetector.empty()) {
                System.err.println("ERROR: CascadeClassifier failed to load!");
                faceDetector = null;
            } else {
                initialized = true;
                System.out.println("=== FaceDetectionService Ready ===");
            }
        } catch (Exception e) {
            System.err.println("FaceDetectionService init failed: " + e.getMessage());
            e.printStackTrace();
        }
    }

    public int detectFaces(String base64Image) {
        if (!initialized || faceDetector == null) {
            System.out.println("FaceDetector not initialized, returning 1 (safe default).");
            return 1;
        }

        if (base64Image == null || base64Image.isEmpty()) {
            return 0;
        }

        try {
            // Clean base64 string
            String cleanBase64 = base64Image;
            if (cleanBase64.contains(",")) {
                cleanBase64 = cleanBase64.split(",")[1];
            }

            byte[] imageBytes = Base64.getDecoder().decode(cleanBase64);

            // Save to temp file and read with OpenCV
            Path tempImg = Files.createTempFile("snapshot", ".jpg");
            Files.write(tempImg, imageBytes);

            Mat image = imread(tempImg.toString());
            Files.deleteIfExists(tempImg);

            if (image.empty()) {
                System.err.println("Failed to decode image");
                return 0;
            }

            // Convert to grayscale
            Mat gray = new Mat();
            cvtColor(image, gray, COLOR_BGR2GRAY);
            equalizeHist(gray, gray);

            // Detect faces
            RectVector faces = new RectVector();
            faceDetector.detectMultiScale(
                    gray,
                    faces,
                    1.1, // scaleFactor
                    3, // minNeighbors
                    0, // flags
                    new Size(30, 30), // minSize
                    new Size(0, 0) // maxSize
            );

            int faceCount = (int) faces.size();
            System.out.println("Detected " + faceCount + " face(s)");

            // Cleanup
            image.release();
            gray.release();

            return faceCount;

        } catch (IllegalArgumentException e) {
            System.err.println("Invalid Base64 image: " + e.getMessage());
            return 0;
        } catch (Exception e) {
            System.err.println("Face detection error: " + e.getMessage());
            e.printStackTrace();
            return 1; // Safe default
        }
    }
}
