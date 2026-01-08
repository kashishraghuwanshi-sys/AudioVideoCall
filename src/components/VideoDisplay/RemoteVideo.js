import React, { useEffect, useRef } from "react";

/**
 * Remote video component
 */
const RemoteVideo = ({ stream, hasVideo, muted, onMutedChange }) => {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      try {
        videoRef.current.muted = muted;
      } catch (e) {
        console.warn("Could not set muted on remote element:", e.message);
      }
      videoRef.current.play().catch((err) => console.log("Play error:", err));
    }
  }, [stream, muted]);

  return (
    <div>
      <p style={{ fontSize: "14px", color: "#666" }}>
        {hasVideo ? "Remote Video:" : "Remote Audio (listening...)"}
      </p>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        webkitPlaysinline="true"
        controls
        style={{
          width: "100%",
          maxWidth: "300px",
          backgroundColor: "black",
          borderRadius: "8px"
        }}
      />
    </div>
  );
};

export default RemoteVideo;

