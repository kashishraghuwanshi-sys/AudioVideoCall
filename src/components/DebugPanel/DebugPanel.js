import React from "react";

/**
 * Debug panel component to display track information
 */
const DebugPanel = ({ localStream, remoteStream, remoteMuted, onRemoteMuteChange }) => {
  return (
    <div style={{ marginTop: 10, marginBottom: 10 }}>
      <label style={{ marginRight: 10 }}>
        <input
          type="checkbox"
          checked={remoteMuted}
          onChange={onRemoteMuteChange}
        />{" "}
        Mute remote playback
      </label>
      <div style={{ fontSize: 12, color: "#444" }}>
        <div>
          Local tracks:{" "}
          {localStream
            ? localStream
                .getTracks()
                .map((t) => `${t.kind}:${t.id}`)
                .join(" | ")
            : "none"}
        </div>
        <div>
          Remote tracks:{" "}
          {remoteStream
            ? remoteStream
                .getTracks()
                .map((t) => `${t.kind}:${t.id}`)
                .join(" | ")
            : "none"}
        </div>
      </div>
    </div>
  );
};

export default DebugPanel;

