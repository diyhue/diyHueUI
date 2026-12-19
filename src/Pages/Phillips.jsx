import { useState, useEffect } from "react";

import axios from "axios";
import { toast } from "react-hot-toast";

import GenericButton from "../components/GenericButton/GenericButton";
import GenericText from "../components/GenericText/GenericText";
import GlassContainer from "../components/GlassContainer/GlassContainer";
import PageContent from "../components/PageContent/PageContent";
import CardGrid from "../components/CardGrid/CardGrid";

const Phillips = ({ HOST_IP, API_KEY }) => {
  const [bridgeIp, setBridgeIp] = useState("192.168.x.x");
  const [hueUser, setHueUser] = useState("");
  const [hueKey, setHueKey] = useState("");
  const [syncBox, setSyncBox] = useState(null);
  // Empty means auto-detect: the bridge finds the box via mDNS.
  const [syncBoxHost, setSyncBoxHost] = useState("");
  const [syncBoxPairing, setSyncBoxPairing] = useState(false);

  useEffect(() => {
    axios
      .get(`${HOST_IP}/api/${API_KEY}/config/hue`)
      .then((result) => {
        setBridgeIp(result.data["ip"]);
        setHueUser(result.data["hueUser"]);
        setHueKey(result.data["hueKey"]);
      })
      .catch((error) => {
        console.error(error);
        toast.error(`Error occurred: ${error.message}`);
      });
  }, [HOST_IP, API_KEY]);

  useEffect(() => {
    axios
      .get(`${HOST_IP}/huesyncbox`)
      .then((response) => {
        const data = response.data;
        setSyncBox(data);
        if (data?.host) setSyncBoxHost(data.host);
        else if (data?.discovered?.length) setSyncBoxHost(data.discovered[0].host);
      })
      .catch(() => {});
  }, [HOST_IP]);

  const pairSyncBox = () => {
    setSyncBoxPairing(true);
    axios
      .post(`${HOST_IP}/huesyncbox`, { host: syncBoxHost }, { timeout: 70000 })
      .then(() => {
        // The bridge may have found the box on its own, so read back the host.
        axios
          .get(`${HOST_IP}/huesyncbox`)
          .then((response) => {
            setSyncBox(response.data);
            if (response.data?.host) setSyncBoxHost(response.data.host);
          })
          .catch(() => setSyncBox({ configured: true, host: syncBoxHost }));
        toast.success("Sync Box linked");
      })
      .catch((error) => {
        console.error(error);
        const detail = error?.response?.data?.error || error.message;
        toast.error(`Sync Box link failed: ${detail}`, { duration: 6000 });
      })
      .finally(() => setSyncBoxPairing(false));
  };

  const pairBridge = () => {
    axios
      .post(`http://${bridgeIp}/api`, {
        devicetype: "diyhue#bridge",
        generateclientkey: true,
      })
      .then((result) => {
        if ("success" in result.data[0]) {
          setHueUser(result.data[0]["success"]["username"]);
          setHueKey(result.data[0]["success"]["clientkey"]);
          axios
            .put(`${HOST_IP}/api/${API_KEY}/config`, {
              hue: {
                ip: bridgeIp,
                hueUser: result.data[0]["success"]["username"],
                hueKey: result.data[0]["success"]["clientkey"],
              },
            })
            .then((fetchedData) => {
              //console.log(fetchedData.data);
              toast.success("Connected, now scan for lights");
            })
            .catch((error) => {
              console.error(error);
              toast.error(`Error occurred: ${error.message}`);
            });
        } else {
          toast.error(result.data[0]["error"]["description"]);
        }
      })
      .catch((error) => {
        console.error(error);
        toast.error(`Error occurred: ${error.message}`);
      });
  };

  return (
    <div className="inner">
      <CardGrid options="main">
        <GlassContainer>
          <PageContent>
            <div className="headline">Pair original Hue Bridge</div>
            <form className="add-form">
              <div className="form-control">
                <GenericText
                  label="Bridge Ip"
                  type="text"
                  placeholder="192.168.x.x"
                  value={bridgeIp}
                  onChange={(e) => setBridgeIp(e)}
                />
              </div>
              <div className="form-control">
                <GenericText
                  label="Hue User"
                  type="text"
                  placeholder="Automatically populated"
                  readOnly={true}
                  value={hueUser}
                />
              </div>
              <div className="form-control">
                <GenericText
                  label="Hue Key"
                  type="text"
                  placeholder="Automatically populated"
                  readOnly={true}
                  value={hueKey}
                />
              </div>
              <div className="form-control">
                <GenericButton
                  value={
                    typeof hueUser === "string" && hueUser.length > 0
                      ? "Pair again"
                      : "Pair"
                  }
                  color="blue"
                  size=""
                  type="submit"
                  onClick={() => pairBridge()}
                />
              </div>
            </form>
          </PageContent>
        </GlassContainer>
        <GlassContainer options="spacer">
          <PageContent>
            <div className="headline">Hue Sync Box - Control</div>
            <p>
              Hold the button on the Sync Box for about 3 seconds until its LED
              blinks green — that opens the Sync Box pairing mode; during this
              the box also negotiates the sync-mode key with the bridge. Then
              press "Link Sync Box" (waits up to 60 s).
            </p>
            <p style={{ fontSize: ".8rem", color: "red" }}>
              Note: "Link Sync Box" only registers this web interface as a
              control client (Start/Stop for the Entertainment page). It does
              not replace pairing the Sync Box with the bridge (bridge Link
              Button + Sync Box button).
            </p>
            <p style={{ fontSize: ".8rem", color: "red" }}>
              Status: {syncBox?.configured ? `linked to web UI (${syncBox.host})` : "not linked"}
              {!syncBox?.configured && syncBox?.discovered?.length > 0 &&
                ` · found: ${syncBox.discovered[0].name} (${syncBox.discovered[0].host})`}
            </p>
            {syncBox && syncBox.sync_key === false && (
              <p style={{ fontSize: ".8rem", color: "red" }}>
                No sync-mode key stored on the bridge — pair the Sync Box first
                (press "Link App" and hold the Sync Box button for ~3 seconds).
              </p>
            )}
            <div className="form-control">
              <GenericText
                label="Sync Box IP (optional)"
                type="text"
                placeholder="auto-detected"
                value={syncBoxHost}
                onChange={(e) => setSyncBoxHost(e)}
              />
            </div>
            <div className="form-control">
              <GenericButton
                value={syncBoxPairing ? "Waiting for button…" : "Link Sync Box"}
                color="blue"
                size=""
                onClick={() => !syncBoxPairing && pairSyncBox()}
              />
            </div>
          </PageContent>
        </GlassContainer>
      </CardGrid>
    </div>
  );
};

export default Phillips;
