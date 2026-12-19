import { useEffect, useState } from "react";

import axios from "axios";
import { toast } from "react-hot-toast";
import { FaTv } from "react-icons/fa";

import CardGrid from "../components/CardGrid/CardGrid";
import GlassContainer from "../components/GlassContainer/GlassContainer";
import GenericButton from "../components/GenericButton/GenericButton";

import "./entertainment.scss";

const Entertainment = ({ HOST_IP, API_KEY }) => {
  const [groups, setGroups] = useState({});
  const [apiUsers, setApiUsers] = useState({});
  const [syncKey, setSyncKey] = useState(null);
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    if (API_KEY === undefined) return;
    const fetchGroups = () => {
      // Only the small groups resource is polled (3 s), not the whole config.
      if (document.hidden) return;
      axios
        .get(`${HOST_IP}/api/${API_KEY}/groups`)
        .then((fetchedData) => setGroups(fetchedData.data || {}))
        .catch((error) => {
          console.error(error);
          toast.error(`Error occurred: ${error.message}`);
        });
    };

    fetchGroups();
    axios
      .get(`${HOST_IP}/api/${API_KEY}/apiUsers`)
      .then((fetchedData) => setApiUsers(fetchedData.data || {}))
      .catch(() => {});
    axios
      .get(`${HOST_IP}/huesyncbox`)
      .then((response) => setSyncKey(response.data?.sync_key))
      .catch(() => {});
    const interval = setInterval(fetchGroups, 3000);
    return () => clearInterval(interval);
  }, [HOST_IP, API_KEY]);

  const setStreamActive = (id, active) => {
    setBusy(id);
    axios
      .put(`${HOST_IP}/entertainment/${id}/sync`, { active })
      .then(() => {
        setGroups((current) => ({
          ...current,
          [id]: {
            ...current[id],
            stream: {
              ...(current[id]?.stream || {}),
              active,
            },
          },
        }));
        toast.success(active ? "Sync mode started" : "Sync mode stopped");
      })
      .catch((error) => {
        console.error(error);
        const detail = error?.response?.data?.error || error.message;
        toast.error(`Sync mode error: ${detail}`);
      })
      .finally(() => setBusy(null));
  };

  const entertainmentGroups = Object.entries(groups || {}).filter(
    ([, group]) => group.type === "Entertainment"
  );

  return (
    <div className="content">
      <div className="inner">
        {syncKey === false && (
          <p className="entertainmentWarning">
            No sync-mode key stored on the bridge — pair the Sync Box first
            (Link Button + Sync Box button).
          </p>
        )}
        {entertainmentGroups.length === 0 ? (
          <p className="entertainmentEmpty">
            No entertainment areas configured. Create one in the Hue App.
          </p>
        ) : (
          <CardGrid>
            {entertainmentGroups.map(([id, group]) => {
              const active = !!group?.stream?.active;
              const owner = group?.stream?.owner;
              const ownerName = apiUsers?.[owner]?.name || owner;
              const lightCount = (group.lights || []).length;
              return (
                <GlassContainer key={id} options="entertainmentCard">
                  <div className="row1">
                    <div className="icon">
                      <FaTv />
                    </div>
                    <div className="text">{group.name}</div>
                  </div>
                  <div className={`streamStatus ${active ? "active" : "inactive"}`}>
                    <span className="dot" />
                    <span>{active ? "Sync mode active" : "Sync mode inactive"}</span>
                  </div>
                  <ul className="details">
                    <li>Class: {group.class || "TV"}</li>
                    <li>
                      Lights: {lightCount}
                    </li>
                    {active && ownerName && <li>Streaming from: {ownerName}</li>}
                  </ul>
                  <div className="actions">
                    <GenericButton
                      color={active ? "red" : "green"}
                      size="small"
                      value={busy === id ? "…" : active ? "Stop sync mode" : "Start sync mode"}
                      onClick={() => busy === null && setStreamActive(id, !active)}
                    />
                  </div>
                </GlassContainer>
              );
            })}
          </CardGrid>
        )}
      </div>
    </div>
  );
};

export default Entertainment;
