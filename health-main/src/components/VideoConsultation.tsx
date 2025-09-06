import React, { useEffect, useRef, useState } from 'react';
import { X, Mic, MicOff, Video, VideoOff } from 'lucide-react';
import { io, Socket } from 'socket.io-client';
import type { Instance as SimplePeerInstance } from 'simple-peer';
import SimplePeer from 'simple-peer';

// Use environment variable for Socket URL
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || '/';

type RTCSdpType = 'offer' | 'answer' | 'pranswer' | 'rollback';

interface SignalData {
  type: RTCSdpType;
  sdp?: string;
  candidate?: RTCIceCandidateInit;
  renegotiate?: boolean;
  transceiverRequest?: {
    kind: string;
    init?: RTCRtpTransceiverInit;
  };
}

interface VideoConsultationProps {
  isOpen: boolean;
  onClose: () => void;
  patientName: string;
  consultationId: string;
  participantId: string;
  isDoctor: boolean;
}

const VideoConsultation: React.FC<VideoConsultationProps> = ({
  isOpen,
  onClose,
  patientName,
  consultationId,
  participantId,
  isDoctor,
}): React.ReactElement | null => {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const socketRef = useRef<Socket | null>(null);
  const peerRef = useRef<SimplePeerInstance | null>(null);
  const roomId = consultationId;

  // ---- Permissions ----
  const checkMediaPermissions = async (): Promise<void> => {
    try {
      const cam = await navigator.permissions.query({ name: 'camera' as any });
      const mic = await navigator.permissions.query({ name: 'microphone' as any });
      if (cam.state === 'denied' || mic.state === 'denied') {
        setError('Camera and microphone access is blocked. Please enable them in your browser settings.');
      }
    } catch {
      // ignore – some browsers don’t support permissions API
    }
  };

  const checkDeviceAvailability = async (): Promise<{ hasVideo: boolean; hasAudio: boolean }> => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter((d) => d.kind === 'videoinput');
      const audioDevices = devices.filter((d) => d.kind === 'audioinput');
      return { hasVideo: videoDevices.length > 0, hasAudio: audioDevices.length > 0 };
    } catch {
      return { hasVideo: false, hasAudio: false };
    }
  };

  // ---- Media initialization ----
  const createPeer = (stream: MediaStream, initiator: boolean) => {
    const peer = new SimplePeer({ initiator, trickle: false, stream });

    peer.on('signal', (data: SignalData) => {
      if (initiator) {
        socketRef.current?.emit('send-signal', {
          userToSignal: participantId,
          callerID: socketRef.current?.id,
          signal: data,
        });
      }
    });

    peer.on('stream', (remote: MediaStream) => {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remote;
      }
      setRemoteStream(remote);
      setError(null);
    });

    peer.on('error', () => {
      setError('Video connection error. Please try again.');
    });

    peerRef.current = peer;
    return peer;
  };

  const initializeMedia = async (): Promise<void> => {
    try {
      await checkMediaPermissions();
      const { hasVideo, hasAudio } = await checkDeviceAvailability();

      if (!hasVideo && !hasAudio) {
        setError('No camera or microphone detected. Please connect your devices and try again.');
        return;
      }
      if (!hasVideo) {
        setError('No camera detected. Proceeding with audio only.');
      }

      let stream: MediaStream;
      try {
        // Try full media (video + audio)
        stream = await navigator.mediaDevices.getUserMedia({ video: hasVideo, audio: true });
      } catch (error: any) {
        // fallback: audio only
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
          setIsVideoOff(true);
          setError('Video not available. The consultation will continue with audio only.');
        } catch {
          setError('Could not access microphone. Please check your device and permissions.');
          return;
        }
      }

      setLocalStream(stream);
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      // if doctor: create peer immediately
      if (isDoctor && socketRef.current?.connected) {
        createPeer(stream, true);
      }
    } catch {
      setError('Failed to access camera or microphone.');
    }
  };

  // ---- Socket setup ----
  useEffect(() => {
    if (isOpen) {
      try {
        socketRef.current = io(SOCKET_URL, {
          reconnectionAttempts: 3,
          timeout: 10000,
          transports: ['websocket', 'polling'],
          withCredentials: true,
        });

        socketRef.current.on('connect', () => {
          setError(null);
          initializeMedia();
        });

        socketRef.current.on('connect_error', () => {
          setError('Failed to connect to video server.');
        });

        socketRef.current.on('disconnect', () => {
          setError('Disconnected from video server.');
        });
      } catch {
        setError('Failed to initialize video connection.');
      }
    }
    return () => {
      cleanup();
      socketRef.current?.disconnect();
    };
  }, [isOpen]);

  // ---- Peer signaling ----
  useEffect(() => {
    if (!socketRef.current || !localStream) return;

    socketRef.current.off('user-joined');
    socketRef.current.off('receiving-returned-signal');

    socketRef.current.on('user-joined', (data: { signal: SignalData; callerID: string }) => {
      const peer = createPeer(localStream, false);
      peer.on('signal', (signalData: SignalData) => {
        socketRef.current?.emit('return-signal', {
          signal: signalData,
          callerID: data.callerID,
        });
      });
      peer.signal(data.signal);
    });

    socketRef.current.on('receiving-returned-signal', (data: { signal: SignalData }) => {
      peerRef.current?.signal(data.signal);
    });

    socketRef.current.emit('join-room', roomId, participantId);
  }, [roomId, participantId, localStream]);

  // ---- Controls ----
  const toggleMute = () => {
    if (localStream) {
      localStream.getAudioTracks().forEach((t) => (t.enabled = !t.enabled));
      setIsMuted((prev) => !prev);
    }
  };

  const toggleVideo = () => {
    if (localStream) {
      localStream.getVideoTracks().forEach((t) => (t.enabled = !t.enabled));
      setIsVideoOff((prev) => !prev);
    }
  };

  const cleanup = () => {
    localStream?.getTracks().forEach((t) => t.stop());
    peerRef.current?.destroy();
    setLocalStream(null);
    setRemoteStream(null);
  };

  const handleEndCall = () => {
    cleanup();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black bg-opacity-75 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl p-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Consultation with {patientName}</h2>
          <button onClick={handleEndCall} className="p-2 hover:bg-gray-100 rounded-full">
            <X className="h-6 w-6" />
          </button>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4">
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative bg-gray-900 rounded-lg aspect-video">
            <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full rounded-lg" />
            <div className="absolute top-4 left-4 bg-black bg-opacity-50 text-white px-3 py-1 rounded-full">
              {patientName} {!remoteStream && '(Connecting...)'}
            </div>
          </div>

          <div className="relative bg-gray-900 rounded-lg aspect-video">
            <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full rounded-lg" />
            <div className="absolute top-4 left-4 bg-black bg-opacity-50 text-white px-3 py-1 rounded-full">
              You {isDoctor ? '(Doctor)' : '(Patient)'}
            </div>
          </div>
        </div>

        <div className="flex justify-center space-x-4 mt-4">
          <button
            onClick={toggleMute}
            className={`p-3 rounded-full ${isMuted ? 'bg-red-500' : 'bg-gray-200'}`}
          >
            {isMuted ? <MicOff className="h-6 w-6 text-white" /> : <Mic className="h-6 w-6" />}
          </button>
          <button
            onClick={toggleVideo}
            className={`p-3 rounded-full ${isVideoOff ? 'bg-red-500' : 'bg-gray-200'}`}
          >
            {isVideoOff ? <VideoOff className="h-6 w-6 text-white" /> : <Video className="h-6 w-6" />}
          </button>
          <button onClick={handleEndCall} className="px-4 py-2 bg-red-500 text-white rounded-lg">
            End Call
          </button>
        </div>
      </div>
    </div>
  );
};

export default VideoConsultation;
