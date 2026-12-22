import { useState, useEffect } from "react";

import axios from "axios";
import { toast } from "react-hot-toast";

import CardGrid from "../components/CardGrid/CardGrid";
import Device from "../components/Device/Device";
import SyncBoxDevice from "../components/SyncBoxDevice/SyncBoxDevice";

const Devices = ({ HOST_IP, API_KEY }) => {
  const [devices, setDevices] = useState({});

  useEffect(() => {
    const fetchDevices = () => {
      if (API_KEY !== undefined) {
        // Sockets are lights in Hue terms; show them here as devices.
        Promise.all([axios.get(`${HOST_IP}/sensors`), axios.get(`${HOST_IP}/lights`)])
          .then(([sensorData, lightData]) => {
            const merged = { ...sensorData.data };
            Object.entries(lightData.data || {}).forEach(([id, light]) => {
              if (light?.config?.archetype === "plug") {
                merged["plug-" + id] = { ...light, type: "ZLLOnOffPlugInUnit" };
              }
            });
            setDevices(merged);
          })
          .catch((error) => {
            console.error(error);
            toast.error(`Error occurred: ${error.message}`, { duration: 5000 });
          });
      }
    };

    fetchDevices();
    const interval = setInterval(() => {
      fetchDevices();
    }, 2000); // <<-- ⏱ 1000ms = 1s
    return () => clearInterval(interval);
  }, [HOST_IP, API_KEY]);

  return (
    <div className="content">
      <div className="inner">
        <CardGrid>
          <SyncBoxDevice HOST_IP={HOST_IP} />
          {Object.entries(devices).map(
            ([id, device]) =>
              device["protocol"] !== "none" && (
                <Device
                  key={id}
                  HOST_IP={HOST_IP}
                  api_key={API_KEY}
                  id={id}
                  device={device}
                />
              )
          )}
        </CardGrid>
      </div>
    </div>
  );
};

export default Devices;
