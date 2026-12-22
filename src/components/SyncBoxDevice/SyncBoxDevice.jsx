import { useEffect, useState } from "react";

import axios from "axios";
import { toast } from "react-hot-toast";
import { FaTv } from "react-icons/fa";

import FlipSwitch from "../FlipSwitch/FlipSwitch";
import GlassContainer from "../GlassContainer/GlassContainer";
import "./syncBoxDevice.scss";

const SyncBoxDevice = ({ HOST_IP }) => {
  const [configured, setConfigured] = useState(null);
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const [brightness, setBrightness] = useState(null);
  const [discovered, setDiscovered] = useState(null);

  useEffect(() => {
    let active = true;
    const fetchState = () => {
      if (document.hidden) return;
      axios
        .get(`${HOST_IP}/huesyncbox/execution`)
        .then((response) => {
          if (!active) return;
          setConfigured(response.data?.configured !== false);
          if (response.data?.state) setState(response.data.state);
        })
        .catch(() => {});
    };
    fetchState();
    const interval = setInterval(fetchState, 5000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [HOST_IP]);

  // An unlinked box is still visible on the LAN via mDNS (_huesync._tcp),
  // so it can be shown here before its API token has been paired.
  useEffect(() => {
    let active = true;
    axios
      .get(`${HOST_IP}/huesyncbox`)
      .then((response) => {
        if (!active) return;
        if (response.data?.configured) setDiscovered([]);
        else setDiscovered(response.data?.discovered || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [HOST_IP]);

  // The box API uses 0-200 with 100 = neutral; show and edit it as 0-100%
  // (50% = neutral).
  useEffect(() => {
    if (state?.brightness !== undefined && state?.brightness !== null) {
      setBrightness(Math.round(state.brightness / 2));
    }
  }, [state?.brightness]);

  if (configured === false) {
    if (!discovered || discovered.length === 0) return null;
    const box = discovered[0];
    return (
      <GlassContainer>
        <div className="top syncBoxDevice">
          <div className="row1">
            <div className="icon">
              <FaTv />
            </div>
            <div className="text">{box.name || "Hue Sync Box"}</div>
            <span className="syncboxState inactive">not linked</span>
          </div>
          <div className="row2">
            <ul>
              <li>Type: {box.devicetype || "Sync Box"}</li>
              <li>IPv4: {box.host}</li>
              <li>Unique ID: {box.uniqueid || "unknown"}</li>
            </ul>
          </div>
          <div className="boxControl">
            <a href="#phillips">Pair under Addons → Philips</a>
          </div>
        </div>
      </GlassContainer>
    );
  }

  if (!state) return null;

  const update = (payload, okText) => {
    setBusy(true);
    axios
      .put(`${HOST_IP}/huesyncbox/execution`, payload)
      .then((response) => {
        if (response.data?.state) setState(response.data.state);
        toast.success(okText);
      })
      .catch((error) => {
        console.error(error);
        const detail = error?.response?.data?.error || error.message;
        toast.error(`Sync Box error: ${detail}`);
      })
      .finally(() => setBusy(false));
  };

  return (
    <GlassContainer>
      <div className="top syncBoxDevice">
        <div className="row1">
          <div className="icon">
            <FaTv />
          </div>
          <div className="text">Hue Sync Box</div>
          <span className={`syncboxState ${state.sync_active ? "active" : "inactive"}`}>
            {state.sync_active ? "syncing" : "idle"}
          </span>
        </div>
        <div className="row2">
          <ul>
            <li>HDMI input: {state.hdmi_source || "unknown"}</li>
            <li>Sync mode: {state.mode || "unknown"}</li>
            <li>HDMI active: {state.hdmi_active ? "yes" : "no"}</li>
            <li>Intensity: {state.intensity || "unknown"}</li>
          </ul>
        </div>
        <div className="boxControl">
          <span>
            Brightness: {brightness ?? Math.round((state.brightness ?? 100) / 2)}% (50% = neutral)
          </span>
          <input
            type="range"
            min="0"
            max="100"
            value={brightness ?? Math.round((state.brightness ?? 100) / 2)}
            onChange={(e) => setBrightness(Number(e.target.value))}
            onMouseUp={() =>
              !busy && brightness !== null &&
              update(
                { brightness: Math.round(Number(brightness) * 2) },
                `Brightness ${brightness}%`
              )
            }
            onTouchEnd={() =>
              !busy && brightness !== null &&
              update(
                { brightness: Math.round(Number(brightness) * 2) },
                `Brightness ${brightness}%`
              )
            }
          />
        </div>
        <div className="boxControl">
          <span>Intensity</span>
          <select
            value={state.intensity || ""}
            onChange={(e) =>
              !busy &&
              update({ intensity: e.target.value }, `Intensity ${e.target.value}`)
            }
          >
            {["subtle", "moderate", "high", "intense"].map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
        </div>
        <div className="hdmiInputs">
          <span>HDMI input</span>
          {[1, 2, 3, 4].map((n) => (
            <button
              key={n}
              type="button"
              className={state.hdmi_source === `input${n}` ? "active" : ""}
              onClick={() =>
                !busy && update({ hdmiSource: `input${n}` }, `HDMI input ${n} selected`)
              }
            >
              {n}
            </button>
          ))}
        </div>
        <div className="backgroundLighting">
          <FlipSwitch
            id="device-background"
            label="Background lighting"
            checked={!!state.background_lighting}
            onChange={(on) =>
              !busy &&
              update(
                { backgroundLighting: on },
                on ? "Background lighting on" : "Background lighting off"
              )
            }
          />
        </div>
        <div className="backgroundLighting">
          <FlipSwitch
            id="device-arc-bypass"
            label="ARC bypass"
            checked={!!state.arc_bypass_mode}
            onChange={(on) =>
              !busy &&
              update(
                { arcBypassMode: on },
                on ? "ARC bypass on" : "ARC bypass off"
              )
            }
          />
        </div>
        <div className="backgroundLighting">
          <FlipSwitch
            id="device-dovi"
            label="Dolby Vision compatibility"
            checked={!!state.force_dovi_native}
            onChange={(on) =>
              !busy &&
              update(
                { forceDoviNative: on },
                on ? "Dolby Vision compatibility on" : "Dolby Vision compatibility off"
              )
            }
          />
        </div>
      </div>
    </GlassContainer>
  );
};

export default SyncBoxDevice;
