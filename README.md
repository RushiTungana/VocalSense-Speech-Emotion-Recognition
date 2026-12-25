# VocalSense — Speech Emotion Recognition

**Project author:** Tungana Rushi  
**Frontend:** HTML, CSS, JavaScript, Three.js  
**Backend planned:** Java 17 / Spring Boot + Python 3.11 / TensorFlow  
**Model:** EfficientNetB0 transfer learning  
**Emotion classes:** Angry, Disgust, Fear, Happy, Neutral, Sad



Live Preview Link :  https://vocalsense-speech-emotion-recogniti.vercel.app/
## Frontend package

This package contains the redesigned VocalSense frontend and this README. The visual direction uses an editorial audio-instrument aesthetic: warm paper, charcoal, muted copper and restrained typography. The hero includes a detailed procedural Three.js microphone scene, while the analysis area supports audio selection, preview and recording controls.

## Run the frontend on Windows

You do **not** need `npm install` for this static HTML/CSS/JavaScript frontend.

1. Extract this ZIP.
2. Open the extracted folder in VS Code.
3. Open **Terminal → New Terminal**.
4. Run:

```powershell
cd frontend
npx --yes http-server . -p 5500
```

5. Open this address in Chrome:

```text
http://127.0.0.1:5500
```

Keep the terminal open while using the website. Press `Ctrl + C` to stop the local server.

If `npx` asks to install `http-server`, allow it. An internet connection is required to load the Three.js module from its CDN.

## API connection setting

The frontend is configured for the local Java API at:

```js
window.SER_API_BASE = 'http://localhost:8080';
```

This is the intended connection for local development when the Java backend is running. Until the Java and Python services are installed and started, the website's layout and audio preview can be explored, but real emotion prediction will not work.

## Full application architecture

```text
Browser / Frontend (port 5500)
        |
        v
Java Spring Boot API (port 8080)
        |
        v
Python Flask + TensorFlow service (port 8000)
        |
        v
Trained EfficientNetB0 model
```

The frontend ZIP does not include the Java backend, Python inference service, trained model weights, or training dataset. Those are separate parts of the full project and will be configured next.

## Model requirement

Real predictions require a trained model checkpoint and matching class-label file:

```text
python-ml/artifacts/speech_emotion_efficientnet_final.h5
python-ml/artifacts/classes.json
```

The previously supplied training notebook reports 93.42% test accuracy, but the reported score is not a model checkpoint and cannot be used to recreate the weights. Do not claim live prediction is ready until the trained artifacts are available and the health endpoint reports that the model is loaded.

## Vercel deployment (frontend only)

When ready to deploy:

- Import the GitHub repository into Vercel.
- Set **Root Directory** to `frontend`.
- Set **Framework Preset** to `Other`.
- Leave **Build Command** blank.
- Set **Output Directory** to `.`.
- Before using live predictions, change `frontend/config.js` to the public Java API URL, for example:

```js
window.SER_API_BASE = 'https://YOUR-JAVA-API.onrender.com';
```

The Java and Python services must be deployed separately. Vercel hosts the static frontend; it does not run the TensorFlow inference service.

## Author

**Tungana Rushi**
