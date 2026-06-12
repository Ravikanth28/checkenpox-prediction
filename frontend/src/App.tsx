import { useEffect, useMemo, useState } from 'react';

type Detection = {
  label: string;
  confidence: number;
  box: number[];
};

type PredictionResponse = {
  model: string;
  classes: string[];
  top_label: string;
  top_confidence: number;
  detection_count: number;
  detections: Detection[];
  annotated_image: string;
};

type SummaryCardProps = {
  label: string;
  value: string;
  hint: string;
};

const apiBase = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000';

function SummaryCard({ label, value, hint }: SummaryCardProps) {
  return (
    <article className="summary-card">
      <span className="summary-label">{label}</span>
      <strong className="summary-value">{value}</strong>
      <span className="summary-hint">{hint}</span>
    </article>
  );
}

function formatConfidence(value: number) {
  return `${(value * 100).toFixed(1)}%`;
}

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [dragActive, setDragActive] = useState(false);
  const [confidence, setConfidence] = useState(0.25);

  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return;
    }

    const nextUrl = URL.createObjectURL(file);
    setPreviewUrl(nextUrl);
    return () => URL.revokeObjectURL(nextUrl);
  }, [file]);

  const topDetection = result?.detections[0];
  const statusTone = useMemo(() => {
    if (!result) return 'neutral';
    if (result.top_label.toLowerCase().includes('normal')) return 'good';
    if (result.detection_count > 0) return 'alert';
    return 'neutral';
  }, [result]);

  async function submitPrediction(selectedFile: File) {
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const response = await fetch(`${apiBase}/predict?conf=${confidence}`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { detail?: string } | null;
        throw new Error(payload?.detail ?? 'Prediction failed. Make sure the API is running.');
      }

      const data = (await response.json()) as PredictionResponse;
      setResult(data);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unexpected error while predicting.');
    } finally {
      setLoading(false);
    }
  }

  function handleFile(nextFile: File | null) {
    if (!nextFile) return;
    setFile(nextFile);
    void submitPrediction(nextFile);
  }

  return (
    <div className="app-shell">
      <div className="ambient ambient-a" />
      <div className="ambient ambient-b" />

      <main className="page">
        <section className="hero">
          <div className="hero-copy">
            <div className="badge">Chickenpox Vision</div>
            <h1>Upload a skin image and inspect the model result instantly.</h1>
            <p>
              This React dashboard connects to the local FastAPI model server, highlights detections,
              and keeps the result view simple enough for quick review.
            </p>
          </div>

          <div className="hero-meta">
            <div>
              <span className="meta-label">API</span>
              <strong>{apiBase}</strong>
            </div>
            <div>
              <span className="meta-label">Model</span>
              <strong>cnn_model.pt</strong>
            </div>
            <div>
              <span className="meta-label">Classes</span>
              <strong>chickenpox, normal</strong>
            </div>
          </div>
        </section>

        <section className="content-grid">
          <div className="left-column">
            <article
              className={`upload-card ${dragActive ? 'upload-card-active' : ''}`}
              onDragOver={(event) => {
                event.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragActive(false);
                handleFile(event.dataTransfer.files?.[0] ?? null);
              }}
            >
              <div className="upload-topline">
                <span className="section-tag">Step 1</span>
                <span className="section-note">Drop an image or browse locally</span>
              </div>

              <label className="dropzone">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(event) => handleFile(event.target.files?.[0] ?? null)}
                />
                <div>
                  <strong>Choose a skin image</strong>
                  <p>PNG, JPG, JPEG, or WEBP are supported.</p>
                </div>
              </label>

              <div className="slider-row">
                <label htmlFor="confidence">Confidence threshold</label>
                <div className="slider-value">{formatConfidence(confidence)}</div>
              </div>
              <input
                id="confidence"
                className="confidence-slider"
                type="range"
                min="0.05"
                max="1"
                step="0.01"
                value={confidence}
                onChange={(event) => setConfidence(Number(event.target.value))}
                onMouseUp={() => {
                  if (file) void submitPrediction(file);
                }}
                onTouchEnd={() => {
                  if (file) void submitPrediction(file);
                }}
              />

              <div className="status-bar">
                <span className={`status-dot ${statusTone}`} />
                <span>
                  {loading ? 'Running prediction...' : result ? 'Prediction complete' : 'Ready for upload'}
                </span>
              </div>

              {error ? <div className="error-banner">{error}</div> : null}
            </article>

            <div className="summary-grid">
              <SummaryCard
                label="Primary result"
                value={result?.top_label ?? 'Waiting'}
                hint="The strongest class from the first returned detection"
              />
              <SummaryCard
                label="Confidence"
                value={result ? formatConfidence(result.top_confidence) : '--'}
                hint="Highest confidence currently returned"
              />
              <SummaryCard
                label="Detections"
                value={result ? String(result.detection_count) : '--'}
                hint="Number of returned bounding boxes"
              />
            </div>
          </div>

          <div className="right-column">
            <article className="preview-card">
              <div className="section-header">
                <div>
                  <span className="section-tag">Step 2</span>
                  <h2>Review the result</h2>
                </div>
                <span className="section-note">Annotated image and detection list</span>
              </div>

              <div className="image-panels">
                <div className="image-panel">
                  <span className="mini-label">Input</span>
                  {previewUrl ? <img src={previewUrl} alt="Uploaded preview" /> : <div className="empty-panel">No image selected</div>}
                </div>
                <div className="image-panel">
                  <span className="mini-label">Annotated</span>
                  {result?.annotated_image ? (
                    <img src={result.annotated_image} alt="Annotated prediction" />
                  ) : (
                    <div className="empty-panel">Prediction will appear here</div>
                  )}
                </div>
              </div>

              <div className="result-strip">
                <div>
                  <span className="meta-label">Model</span>
                  <strong>{result?.model ?? 'cnn_model.pt'}</strong>
                </div>
                <div>
                  <span className="meta-label">Backend</span>
                  <strong>FastAPI</strong>
                </div>
                <div>
                  <span className="meta-label">Top box</span>
                  <strong>{topDetection ? topDetection.label : 'None yet'}</strong>
                </div>
              </div>

              <div className="detections-list">
                <h3>Detections</h3>
                {result?.detections.length ? (
                  result.detections.map((detection, index) => (
                    <div className="detection-row" key={`${detection.label}-${index}`}>
                      <div className="detection-head">
                        <span>{detection.label}</span>
                        <strong>{formatConfidence(detection.confidence)}</strong>
                      </div>
                      <div className="detection-bar">
                        <span style={{ width: `${detection.confidence * 100}%` }} />
                      </div>
                      <small>
                        Box: {detection.box.map((value) => value.toFixed(1)).join(', ')}
                      </small>
                    </div>
                  ))
                ) : (
                  <div className="empty-list">Upload an image to populate detections.</div>
                )}
              </div>
            </article>
          </div>
        </section>
      </main>
    </div>
  );
}
