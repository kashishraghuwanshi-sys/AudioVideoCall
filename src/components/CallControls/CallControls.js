import React from "react";
import CallButton from "./CallButton";

/**
 * Call controls component for active calls
 */
const CallControls = ({
  hasVideo,
  audioOrigin,
  showAllControls,
  localMuted,
  onToggleMute,
  onRemoveVideo,
  onEndCall,
  onToggleControls,
  onSwitchCamera
}) => {
  const buttonStyle = {
    padding: "10px 20px",
    marginRight: "10px",
    border: "none",
    borderRadius: "4px",
    cursor: "pointer",
    fontSize: "14px"
  };

  if (!showAllControls) {
    return (
      <div>
        {/* Minimal controls */}
        {hasVideo && (
          <CallButton
            onClick={onRemoveVideo}
            label="Remove Video"
            style={{ ...buttonStyle, backgroundColor: "#ff9800" }}
          />
        )}
        {hasVideo && (
          <CallButton
            onClick={onSwitchCamera}
            label="Switch Camera"
            style={{ ...buttonStyle, backgroundColor: "#607d8b" }}
          />
        )}

        {/* Local mute control */}
        <label style={{ marginLeft: 8, marginRight: 8, fontSize: 14 }}>
          <input
            type="checkbox"
            checked={localMuted}
            onChange={(e) => onToggleMute(e.target.checked)}
          />{" "}
          Mute mic
        </label>

        <button
          onClick={onToggleControls}
          style={{
            padding: "8px 12px",
            marginLeft: "8px",
            background: "transparent",
            color: "#333",
            border: "1px solid #ddd",
            borderRadius: "4px",
            cursor: "pointer"
          }}
        >
          Show controls
        </button>
      </div>
    );
  }

  return (
    <div>
      <CallButton
        onClick={onEndCall}
        label="End Call"
        style={{ ...buttonStyle, backgroundColor: "#f44336" }}
      />
      {hasVideo && (
        <CallButton
          onClick={onRemoveVideo}
          label="Remove Video"
          style={{ ...buttonStyle, backgroundColor: "#ff9800" }}
        />
      )}
      {hasVideo && (
        <CallButton
          onClick={onSwitchCamera}
          label="Switch Camera"
          style={{ ...buttonStyle, backgroundColor: "#607d8b" }}
        />
      )}

      {/* Local mute control */}
      <label style={{ marginLeft: 8, marginRight: 8, fontSize: 14 }}>
        <input
          type="checkbox"
          checked={localMuted}
          onChange={(e) => onToggleMute(e.target.checked)}
        />{" "}
        Mute mic
      </label>

      <button
        onClick={onToggleControls}
        style={{
          padding: "8px 12px",
          marginLeft: "8px",
          background: "transparent",
          color: "#333",
          border: "1px solid #ddd",
          borderRadius: "4px",
          cursor: "pointer"
        }}
      >
        Hide controls
      </button>
    </div>
  );
};

export default CallControls;

