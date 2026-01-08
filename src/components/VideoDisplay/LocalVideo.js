import React, { useEffect, useRef } from "react";

/**
 * Local video component
 */
const LocalVideo = ({ stream }) => {
  const videoRef = useRef(null);

  useEffect(() => {
    if (!videoRef.current) return;

    if (stream) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(() => {});

      const onTrackChange = () => {
        // Re-assign srcObject and attempt play when tracks change on the same stream object
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      };

      stream.addEventListener('addtrack', onTrackChange);
      stream.addEventListener('removetrack', onTrackChange);

      return () => {
        stream.removeEventListener('addtrack', onTrackChange);
        stream.removeEventListener('removetrack', onTrackChange);
      };
    } else {
      videoRef.current.srcObject = null;
    }
  }, [stream]);

  if (!stream) return null;

  return (
    <div>
      <p style={{ fontSize: "14px", color: "#666" }}>Your Video:</p>
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        webkitPlaysinline="true"
        style={{
          width: "100%",
          maxWidth: "300px",
          backgroundColor: "black",
          borderRadius: "8px",
          transform: "scaleX(-1)"
        }}
      />
    </div>
  );
};

export default LocalVideo;

