import React, { useEffect, useState } from "react";

import axios from "axios";
import { toast } from "react-hot-toast";
import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';

import Layout from "./Mainframe/Layout";
import GlassContainer from "./components/GlassContainer/GlassContainer";
import loading from "./components/Loader/Loader";
import PageContent from "./components/PageContent/PageContent";
import "./App.scss";

const App = () => {
  const [API_KEY, setAPI_KEY] = useState();
  const [isLoading, setIsLoading] = useState(true);
  const [keyError, setKeyError] = useState("");

  const HOST_IP = import.meta.env.DEV ? "/bridge" : "";

  useEffect(() => {
    axios
      .get(`${HOST_IP}/get-key`)
      .then((result) => {
        if (typeof result.data === "string" && result.data.length === 32) {
          setAPI_KEY(result.data);
        } else {
          console.error(`Unable to fetch API_KEY! from ${HOST_IP}/get-key`);
          toast.error("Unable to fetch API_KEY!");
          setKeyError("Unable to fetch API_KEY! Sign in to the bridge, then reload this page.");
        }
      })
      .catch((error) => {
        console.error(error);
        toast.error(`Error occurred: ${error.message}`);
        setKeyError(`Error occurred: ${error.message}`);
      })
      .finally(() => {
        setIsLoading(false); // Ensure loading is set to false after the request
      });
  }, []);

  if (isLoading) {
    //console.log("Loading API_KEY...");
    return loading("API KEY"); // Show loading spinner while fetching API_KEY
  }

  if (import.meta.env.DEV && keyError) {
    return (
      <main className="bridgeAuthError">
        <GlassContainer options="bridgeAuthErrorCard">
          <PageContent>
            <h1 className="headline">Bridge login required</h1>
            <p role="alert">{keyError}</p>
            <a href="/login">Sign in to diyHue Bridge</a>
          </PageContent>
        </GlassContainer>
      </main>
    );
  }

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <React.Suspense fallback={loading()}>
        <Layout HOST_IP={HOST_IP} API_KEY={API_KEY} />
      </React.Suspense>
    </LocalizationProvider>
  );
};

export default App;
