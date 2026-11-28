import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { roomId } from '../api';
import { connectCall } from '../signaling';
import { PageHead } from './Ui';

// Free public STUN server for finding the best route between two browsers.
// Strict networks (some college or office Wi-Fi) may also need a TURN relay server.
const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

export default function VideoCall({ user }) {
  const { peerId } = useParams(); const { state } = useLocation(); const nav = useNavigate();
  const peerName = state?.name || 'the other person';
  const [status, setStatus] = useState('starting');   // starting, waiting, connecting, connected, failed
  const [err, setErr] = useState(''); const [muted, setMuted] = useState(false); const [camOff, setCamOff] = useState(false); const [noCam, setNoCam] = useState(false);
  const local = useRef(), remote = useRef(), stream = useRef(), pcRef = useRef(), sig = useRef();

  useEffect(() => {
    let dead = false; let chain = Promise.resolve();
    const queue = fn => { chain = chain.then(fn).catch(e => console.warn('call:', e)); };   // handle signals one at a time, in order
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) return setErr('Video calls need a secure page (https or localhost) and a modern browser.');
      let s;
      try { s = await navigator.mediaDevices.getUserMedia({ video: true, audio: true }); }
      catch { try { s = await navigator.mediaDevices.getUserMedia({ audio: true }); setNoCam(true); }
        catch { return setErr('Camera and microphone are blocked or not available. Allow access in the browser address bar and try again.'); } }
      if (dead) return s.getTracks().forEach(t => t.stop());
      stream.current = s; if (local.current) local.current.srcObject = s;

      const makePc = () => {
        pcRef.current?.close();
        const pc = new RTCPeerConnection(ICE);
        s.getTracks().forEach(t => pc.addTrack(t, s));
        pc.ontrack = e => { if (remote.current) remote.current.srcObject = e.streams[0]; };
        pc.onicecandidate = e => { if (e.candidate) sig.current?.send({ candidate: e.candidate.toJSON() }); };   // plain data, so any channel can carry it;
        pc.onconnectionstatechange = () => { if (pcRef.current !== pc) return; if (pc.connectionState === 'connected') setStatus('connected'); else if (pc.connectionState === 'failed') setStatus('failed'); };
        pcRef.current = pc; return pc;
      };

      sig.current = connectCall(roomId(user._id, peerId), {
        // the person already in the call starts the connection when the other joins
        onPeerJoined: () => queue(async () => { setStatus('connecting'); const pc = makePc(); await pc.setLocalDescription(await pc.createOffer()); sig.current.send({ sdp: pc.localDescription.toJSON() }); }),
        onSignal: data => queue(async () => {
          if (data.sdp) {
            setStatus('connecting');
            const pc = data.sdp.type === 'offer' ? makePc() : pcRef.current; if (!pc) return;
            await pc.setRemoteDescription(data.sdp);
            if (data.sdp.type === 'offer') { await pc.setLocalDescription(await pc.createAnswer()); sig.current.send({ sdp: pc.localDescription.toJSON() }); }
          } else if (data.candidate && pcRef.current) { try { await pcRef.current.addIceCandidate(data.candidate); } catch { /* late candidate */ } }
        }),
        onPeerLeft: () => queue(async () => { pcRef.current?.close(); pcRef.current = null; if (remote.current) remote.current.srcObject = null; setStatus('waiting'); }),
        onDenied: msg => setErr(msg),
      }, { userId: user._id, peerId, name: user.name });
      setStatus('waiting');
    })();
    return () => { dead = true; sig.current?.leave(); pcRef.current?.close(); stream.current?.getTracks().forEach(t => t.stop()); };
  }, [peerId]);

  const toggleMic = () => { stream.current?.getAudioTracks().forEach(t => { t.enabled = muted; }); setMuted(!muted); };
  const toggleCam = () => { stream.current?.getVideoTracks().forEach(t => { t.enabled = camOff; }); setCamOff(!camOff); };
  const TEXT = { starting: 'Starting camera and microphone...', waiting: `Waiting for ${peerName} to join...`, connecting: 'Connecting...', connected: 'Connected',
    failed: 'Connection failed. Leave and join again. Some strict networks need a relay (TURN) server.' };

  return (
    <>
      <PageHead title={`Video call with ${peerName}`} sub="A private one-to-one call inside the platform. Your camera and microphone are used only during the call." />
      {err && <div className="empty" role="alert" style={{ marginBottom: 14, color: 'var(--bad)' }}>{err}</div>}
      <div className="stage">
        <video ref={remote} className="remote" autoPlay playsInline aria-label={`Video of ${peerName}`} />
        {status !== 'connected' && !err && <div className="overlay"><p>{TEXT[status]}</p></div>}
        <video ref={local} className="local" autoPlay playsInline muted aria-label="Your video" />
      </div>
      <div className="controls">
        <button className={muted ? 'maroon' : 'quiet'} onClick={toggleMic} aria-pressed={muted}>{muted ? 'Unmute' : 'Mute'}</button>
        <button className={camOff ? 'maroon' : 'quiet'} onClick={toggleCam} disabled={noCam} aria-pressed={camOff}>{camOff ? 'Turn camera on' : 'Turn camera off'}</button>
        <button className="maroon" onClick={() => nav('/chat')}>Leave call</button>
      </div>
      <p className="muted" style={{ textAlign: 'center' }}>Status: <b id="call-status">{TEXT[status]}</b>{noCam && ' (camera not available, audio only)'}</p>
    </>
  );
}
