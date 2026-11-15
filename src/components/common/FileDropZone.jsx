import { useState, useRef } from 'react';
import { Upload } from 'lucide-react';
import { formatFileSize } from '../../utils/fileHelpers';

export default function FileDropZone({ accept, multiple = false, hideList = false, onFiles, maxSize = 50 * 1024 * 1024, label }) {
  const [dragOver, setDragOver] = useState(false);
  const [files, setFiles] = useState([]);
  const inputRef = useRef();

  const handleFiles = (fileList) => {
    const arr = Array.from(fileList);
    setFiles(arr);
    if (onFiles) onFiles(multiple ? arr : arr[0]);
  };

  const handleDrop = (e) => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files); };
  const handleDragOver = (e) => { e.preventDefault(); setDragOver(true); };
  const handleDragLeave = () => setDragOver(false);

  return (
    <div>
      <div
        className={`drop-zone ${dragOver ? 'drag-over' : ''}`}
        onDrop={handleDrop} onDragOver={handleDragOver} onDragLeave={handleDragLeave}
        onClick={() => inputRef.current?.click()}
      >
        <Upload size={40} className="drop-zone-icon" />
        <h3>{label || 'Drop your file here'}</h3>
        <p>or click to browse • Max {formatFileSize(maxSize)}</p>
        <input ref={inputRef} type="file" accept={accept} multiple={multiple} style={{ display: 'none' }}
          onChange={(e) => handleFiles(e.target.files)} />
      </div>
      {!hideList && files.length > 0 && (
        <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {files.map((f, i) => (
            <div key={i} style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between' }}>
              <span>{f.name}</span>
              <span>{formatFileSize(f.size)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
