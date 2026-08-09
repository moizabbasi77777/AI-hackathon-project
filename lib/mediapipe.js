/**
 * MediaPipe Pose Detection Utility
 * Client-side only - uses MediaPipe Tasks Vision for pose landmark detection
 * and body metric estimation from uploaded images.
 */

/**
 * Estimate body metrics from pose landmarks.
 * This is a simplified estimation based on body proportions detected by MediaPipe.
 * 
 * @param {Array} landmarks - Array of pose landmarks from MediaPipe
 * @returns {Object} Estimated body metrics
 */
export function estimateBodyMetrics(landmarks) {
  if (!landmarks || landmarks.length === 0) {
    return {
      estimatedBMI: 22,
      fitnessScore: 50,
      postureScore: 70,
      bodyType: 'average',
    };
  }

  // Use landmark positions to estimate body proportions
  // Key landmarks: shoulders (11,12), hips (23,24), knees (25,26), ankles (27,28)
  const leftShoulder = landmarks[11];
  const rightShoulder = landmarks[12];
  const leftHip = landmarks[23];
  const rightHip = landmarks[24];
  const leftKnee = landmarks[25];
  const rightKnee = landmarks[26];
  const leftAnkle = landmarks[27];
  const rightAnkle = landmarks[28];

  // Calculate shoulder width relative to hip width
  const shoulderWidth = Math.abs(leftShoulder.x - rightShoulder.x);
  const hipWidth = Math.abs(leftHip.x - rightHip.x);
  const torsoLength = Math.abs((leftShoulder.y + rightShoulder.y) / 2 - (leftHip.y + rightHip.y) / 2);
  const legLength = Math.abs((leftHip.y + rightHip.y) / 2 - (leftAnkle.y + rightAnkle.y) / 2);

  // Shoulder-to-hip ratio for body type estimation
  const shoulderHipRatio = shoulderWidth / (hipWidth || 0.001);

  // Estimate body type
  let bodyType = 'average';
  if (shoulderHipRatio > 1.4) bodyType = 'athletic';
  else if (shoulderHipRatio > 1.2) bodyType = 'average';
  else bodyType = 'endomorph';

  // Rough BMI estimation (this is approximate - real BMI needs weight/height)
  const proportionScore = (hipWidth / shoulderWidth) * 100;
  let estimatedBMI = 18.5 + proportionScore * 0.15;
  estimatedBMI = Math.max(16, Math.min(40, estimatedBMI));

  // Posture score based on shoulder alignment
  const shoulderTilt = Math.abs(leftShoulder.y - rightShoulder.y);
  const postureScore = Math.max(0, Math.min(100, 100 - shoulderTilt * 500));

  // Fitness score (composite of proportions and posture)
  const fitnessScore = Math.round((postureScore * 0.4 + (100 - Math.abs(estimatedBMI - 22) * 5) * 0.6));

  return {
    estimatedBMI: Math.round(estimatedBMI * 10) / 10,
    fitnessScore: Math.max(10, Math.min(100, fitnessScore)),
    postureScore: Math.round(postureScore),
    bodyType,
    shoulderHipRatio: Math.round(shoulderHipRatio * 100) / 100,
  };
}

/**
 * Process an image and detect pose landmarks using MediaPipe Tasks Vision.
 * Must be called on the client side only.
 * 
 * @param {HTMLImageElement} imageElement - The image element to process
 * @returns {Promise<Object>} Detection results with landmarks
 */
export async function detectPose(imageElement) {
  try {
    // Dynamically import MediaPipe Tasks Vision (client-side only)
    const { PoseLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision');

    const vision = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
    );

    const poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
        delegate: 'GPU',
      },
      runningMode: 'IMAGE',
      numPoses: 1,
    });

    const result = poseLandmarker.detect(imageElement);

    poseLandmarker.close();

    if (result.landmarks && result.landmarks.length > 0) {
      return {
        success: true,
        landmarks: result.landmarks[0],
        metrics: estimateBodyMetrics(result.landmarks[0]),
      };
    }

    return {
      success: false,
      landmarks: [],
      metrics: estimateBodyMetrics([]),
    };
  } catch (error) {
    console.error('MediaPipe pose detection error:', error);
    return {
      success: false,
      landmarks: [],
      metrics: estimateBodyMetrics([]),
      error: error.message,
    };
  }
}

/**
 * Process multiple body images and aggregate metrics
 * @param {HTMLImageElement[]} images - Array of image elements [front, back, left, right]
 * @returns {Promise<Object>} Aggregated body metrics
 */
export async function processBodyImages(images) {
  const results = [];

  for (const img of images) {
    if (img) {
      const result = await detectPose(img);
      results.push(result);
    }
  }

  // Aggregate metrics from all detected poses
  const validResults = results.filter((r) => r.success);

  if (validResults.length === 0) {
    return {
      success: false,
      metrics: estimateBodyMetrics([]),
      detectedPoses: 0,
    };
  }

  const avgMetrics = {
    estimatedBMI:
      validResults.reduce((sum, r) => sum + r.metrics.estimatedBMI, 0) / validResults.length,
    fitnessScore:
      Math.round(validResults.reduce((sum, r) => sum + r.metrics.fitnessScore, 0) / validResults.length),
    postureScore:
      Math.round(validResults.reduce((sum, r) => sum + r.metrics.postureScore, 0) / validResults.length),
    bodyType: validResults[0].metrics.bodyType,
  };

  return {
    success: true,
    metrics: avgMetrics,
    detectedPoses: validResults.length,
    totalImages: images.filter(Boolean).length,
  };
}
