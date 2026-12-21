import React from 'react';
import { buildYouTubeEmbedUrl } from '../../utils/video';

export default function VideoWatchModal({ video, onClose, onOpenMcq }) {
  if (!video) return null;

  const { video_id: videoId = 0, title = 'Watch Video', url = '', mcqCount = 0, canManageMcqs = false } = video;
  const embedUrl = buildYouTubeEmbedUrl(url);
  const showMcqBtn = Number(videoId) > 0 && (Number(mcqCount) > 0 || canManageMcqs);

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="video-modal-card">
        <div
          style={{
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            borderBottom: '1px solid #1e293b',
            color: 'white',
          }}
        >
          <h3
            style={{
              fontSize: 15,
              fontWeight: 700,
              maxWidth: '72%',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {title}
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {showMcqBtn && (
              <button
                type="button"
                style={{
                  background: '#4f46e5',
                  color: '#fff',
                  border: 'none',
                  padding: '6px 12px',
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
                onClick={() => {
                  onClose();
                  onOpenMcq(videoId, title);
                }}
              >
                {canManageMcqs ? `📝 Manage MCQs (${mcqCount})` : `📝 Take Quiz (${mcqCount})`}
              </button>
            )}
            <button className="modal-dialog-close" onClick={onClose}>
              &times;
            </button>
          </div>
        </div>
        <div className="video-viewport">
          {embedUrl ? (
            <iframe
              src={embedUrl}
              title={title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <video controls autoPlay style={{ width: '100%', height: '100%' }}>
              <source src={url} />
              Your browser does not support the video tag.
            </video>
          )}
        </div>
      </div>
    </div>
  );
}
