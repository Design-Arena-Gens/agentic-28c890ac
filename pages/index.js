import { useEffect, useMemo, useRef, useState } from 'react';
import Head from 'next/head';
import styles from '../styles/Home.module.css';

const narrationScript = [
  {
    subtitle: 'रात गहरी है, फिर भी उसका हौसला जल रहा है…',
    speech: 'रात बहुत गहरी हो चुकी है, मगर यह लड़का अब भी मेहनत कर रहा है।',
    pauseAfter: 1200
  },
  {
    subtitle: 'पीछे की फुसफुसाहट उसके दिल पर निशान छोड़ती है।',
    speech: 'लोगों की फुसफुसाहट उसे चुभती है, पर वह हार नहीं मानता।',
    pauseAfter: 1400
  },
  {
    subtitle: 'एक प्रकाश की किरण, और एक आवाज़ उसकी ओर मुड़ती है।',
    speech: 'बेटा, रात की तन्हाई तुम्हारी ताकत बन सकती है।',
    pauseAfter: 1600
  },
  {
    subtitle: 'बुद्धिमान की सीख दिल में उतरती है।',
    speech: 'जो सपने तुम्हें जगाए रखते हैं, वही तुम्हें दुनिया से आगे ले जाएंगे।',
    pauseAfter: 1600
  },
  {
    subtitle: 'वह अब मुस्कुरा कर पन्नों को रोशनी में भर देता है।',
    speech: 'याद रखो, तुम्हें आंकने वाले कल तुम्हारी कहानी से प्रेरित होंगे।',
    pauseAfter: 2200
  }
];

const overlayTitle = 'रात के राही';
const overlaySubtitle = 'मेहनत की रौशनी किसी सनसनी से कम नहीं होती';

export default function Home() {
  const [isSceneActive, setSceneActive] = useState(false);
  const [subtitleIndex, setSubtitleIndex] = useState(-1);
  const [speechSupported, setSpeechSupported] = useState(true);
  const audioContextRef = useRef(null);
  const chordIntervalRef = useRef(null);
  const voicesRef = useRef([]);

  const particleStyles = useMemo(
    () =>
      Array.from({ length: 18 }).map((_, idx) => ({
        left: `${Math.random() * 100}%`,
        animationDelay: `${Math.random() * -12}s`,
        animationDuration: `${9 + Math.random() * 5}s`,
        opacity: 0.4 + Math.random() * 0.4,
        transform: `scale(${0.6 + Math.random() * 0.8})`,
        background:
          idx % 3 === 0
            ? 'rgba(255, 232, 170, 0.55)'
            : idx % 3 === 1
            ? 'rgba(255, 200, 140, 0.4)'
            : 'rgba(255, 214, 160, 0.35)'
      })),
    []
  );

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const handleVoices = () => {
        voicesRef.current = window.speechSynthesis.getVoices();
      };

      handleVoices();
      window.speechSynthesis.addEventListener('voiceschanged', handleVoices);

      return () => {
        window.speechSynthesis.removeEventListener('voiceschanged', handleVoices);
      };
    }

    setSpeechSupported(false);

    return undefined;
  }, []);

  useEffect(() => {
    return () => {
      stopMusic();
      stopNarration();
    };
  }, []);

  const stopMusic = () => {
    if (chordIntervalRef.current) {
      clearInterval(chordIntervalRef.current);
      chordIntervalRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
  };

  const stopNarration = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSubtitleIndex(-1);
  };

  const startMusic = async () => {
    if (typeof window === 'undefined') {
      return;
    }

    if (audioContextRef.current) {
      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }
      return;
    }

    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) {
      return;
    }

    const ctx = new Context();
    audioContextRef.current = ctx;

    const master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);

    const atmosphereNoise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const data = atmosphereNoise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * 0.45;
    }
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = atmosphereNoise;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'highshelf';
    noiseFilter.frequency.setValueAtTime(1200, ctx.currentTime);
    noiseFilter.gain.setValueAtTime(-8, ctx.currentTime);
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.05;
    noiseSource.loop = true;
    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(master);
    noiseSource.start();

    const chords = [
      [196, 293.66, 392], // G major
      [174.61, 261.63, 349.23], // F major
      [196, 293.66, 440], // D mix
      [174.61, 261.63, 392] // Bb add9 feel
    ];

    let chordIndex = 0;

    const scheduleChord = () => {
      if (!audioContextRef.current) {
        return;
      }
      const now = ctx.currentTime;
      const chord = chords[chordIndex % chords.length];
      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime((idx - 1) * 5, now);

        const gainNode = ctx.createGain();
        const baseGain = idx === 0 ? 0.16 : idx === 1 ? 0.12 : 0.08;
        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(baseGain, now + 1.8);
        gainNode.gain.linearRampToValueAtTime(baseGain * 0.85, now + 4.5);
        gainNode.gain.linearRampToValueAtTime(0, now + 7.2);

        const slowLFO = ctx.createOscillator();
        slowLFO.frequency.setValueAtTime(0.16 + idx * 0.03, now);
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = baseGain * 0.32;
        slowLFO.connect(lfoGain);
        lfoGain.connect(gainNode.gain);
        slowLFO.start(now);
        slowLFO.stop(now + 7.5);

        osc.connect(gainNode);
        gainNode.connect(master);
        osc.start(now);
        osc.stop(now + 7.6);
      });

      const bell = ctx.createOscillator();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(chord[0] * 2, now);
      const bellGain = ctx.createGain();
      bellGain.gain.setValueAtTime(0, now);
      bellGain.gain.linearRampToValueAtTime(0.08, now + 0.35);
      bellGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
      bell.connect(bellGain);
      bellGain.connect(master);
      bell.start(now + 0.2);
      bell.stop(now + 2.8);

      chordIndex += 1;
    };

    scheduleChord();
    chordIntervalRef.current = setInterval(scheduleChord, 6200);
  };

  const playNarration = () => {
    if (typeof window === 'undefined') {
      return;
    }

    if (!('speechSynthesis' in window)) {
      setSpeechSupported(false);
      narrationScript.forEach((line, idx) => {
        setTimeout(() => setSubtitleIndex(idx), idx * 2200);
      });
      return;
    }

    window.speechSynthesis.cancel();

    const voices = voicesRef.current;
    const preferredVoice =
      voices.find((voice) => voice.lang?.toLowerCase().startsWith('hi') && voice.name?.toLowerCase().includes('male')) ||
      voices.find((voice) => voice.lang?.toLowerCase().startsWith('hi')) ||
      voices.find((voice) => voice.lang?.toLowerCase().includes('en-in'));

    const speakLine = (index) => {
      if (index >= narrationScript.length) {
        setTimeout(() => setSubtitleIndex(-1), 4200);
        return;
      }

      const segment = narrationScript[index];
      setSubtitleIndex(index);
      const utterance = new SpeechSynthesisUtterance(segment.speech);
      utterance.lang = preferredVoice?.lang || 'hi-IN';
      utterance.voice = preferredVoice || null;
      utterance.rate = 0.94;
      utterance.pitch = 0.74;
      utterance.volume = 0.92;
      utterance.onend = () => {
        setTimeout(() => speakLine(index + 1), segment.pauseAfter);
      };
      utterance.onerror = () => {
        setSpeechSupported(false);
        setTimeout(() => speakLine(index + 1), segment.pauseAfter);
      };

      window.speechSynthesis.speak(utterance);
    };

    speakLine(0);
  };

  const handleStart = async () => {
    if (isSceneActive) {
      return;
    }
    setSceneActive(true);
    await startMusic();
    playNarration();
  };

  const currentSubtitle = subtitleIndex >= 0 ? narrationScript[subtitleIndex]?.subtitle : '';

  return (
    <>
      <Head>
        <title>रात के राही | प्रेरक एनीमेशन</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta
          name="description"
          content="रात के अंधेरे में एक परिश्रमी लड़के की प्रेरक कहानी, 2D सिनेमैटिक एनीमेशन और हिंदी वॉयसओवर के साथ।"
        />
      </Head>
      <main className={styles.page}>
        <div className={styles.sceneFrame}>
          <div className={styles.grain} />
          <div className={styles.nightSky} />
          <div className={styles.stars} />
          <div className={styles.wisdomGlow} />

          <div className={styles.titleCard}>
            <h1>{overlayTitle}</h1>
            <p>{overlaySubtitle}</p>
          </div>

          <div className={styles.backgroundObservers}>
            <div className={styles.observer} />
            <div className={styles.observer} />
            <div className={styles.observer} />
          </div>

          <div className={styles.boyDesk}>
            <div className={styles.boy}>
              <div className={styles.head}>
                <div className={styles.hair} />
              </div>
              <div className={styles.body} />
              <div className={`${styles.arm} ${styles.pen}`} />
              <div className={`${styles.arm} ${styles.support}`} />
            </div>
            <div className={styles.desk}>
              <div className={styles.book} />
            </div>
          </div>

          <div className={styles.wiseMan}>
            <div className={styles.head}>
              <div className={styles.beard} />
            </div>
            <div className={styles.cloak} />
            <div className={styles.staff} />
          </div>

          <div className={styles.streetLight}>
            <div className={styles.lampHead} />
            <div className={styles.pole} />
            <div className={styles.lampGlow} />
          </div>

          <div className={styles.ground} />

          <div className={styles.floatingParticles}>
            {particleStyles.map((style, idx) => (
              <span key={idx} style={style} />
            ))}
          </div>

          <div className={`${styles.startOverlay} ${isSceneActive ? styles.hidden : ''}`}>
            <h2>रात के संग चलें</h2>
            <p>हिंदी वॉयसओवर और ऑर्केस्ट्रल माहौल शुरू करने के लिए टैप या क्लिक करें।</p>
            <button type="button" className={styles.startButton} onClick={handleStart}>
              शुरुआत करें
            </button>
            <div className={styles.startHint}>ध्वनि और एनीमेशन एक साथ उभरेंगे</div>
            <div className={styles.techNote}>यदि ध्वनि तुरंत नहीं चलती तो अपने ब्राउज़र की मीडिया अनुमति जाँचें।</div>
          </div>

          {currentSubtitle ? <div className={styles.subtitle}>{currentSubtitle}</div> : null}
          {!speechSupported && (
            <div className={styles.fallbackNotice}>ब्राउज़र हिंदी वॉयस को सपोर्ट नहीं करता। उपशीर्षक पढ़ें।</div>
          )}
        </div>
      </main>
    </>
  );
}
