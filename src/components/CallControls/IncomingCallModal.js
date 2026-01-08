import React from "react";
import CallButton from "./CallButton";

/**
 * Incoming call modal component
 */
const IncomingCallModal = ({ incomingCall, onAccept, onReject }) => {
  if (!incomingCall) return null;

  return (
    <div
      style={{
        backgroundColor: "#fff3cd",
        padding: "15px",
        borderRadius: "4px",
        marginBottom: "10px"
      }}
    >
      <p style={{ marginBottom: "10px" }}>
        Incoming {incomingCall.callType} call...
      </p>
      <CallButton
        onClick={onAccept}
        label="Accept"
        icon="✓"
        style={{ backgroundColor: "#4CAF50", marginRight: "10px" }}
      />
      <CallButton
        onClick={onReject}
        label="Reject"
        icon="✕"
        style={{ backgroundColor: "#f44336" }}
      />
    </div>
  );
};

export default IncomingCallModal;

