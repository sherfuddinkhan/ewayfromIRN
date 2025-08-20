import React, { useState, useEffect, useCallback, useMemo } from 'react';

/**
 * Main application component with added API posting functionality.
 * It provides UI for entering API headers and sending the encrypted payload.
 */
export default function App() {
  // Use a ref to store the CryptoJS library instance after it's loaded.
  const cryptoJsRef = React.useRef(null);
  const [isCryptoJSLoaded, setIsCryptoJSLoaded] = useState(false);

  // State variables for the application data and UI.
  const [sek, setSek] = useState('L2NyeXB0by9jaGF0LXJlcXVlc3Q='); // Sample SEK (Base64-encoded)
  const [base64EncodedJson, setBase64EncodedJson] = useState('');
  const [encryptedPayload, setEncryptedPayload] = useState('');
  const [apiResponse, setApiResponse] = useState(null);
  const [error, setError] = useState(null);

  // Dynamic Invoice JSON attributes with initial values.
  const [irn, setIrn] = useState('f6b3b0d131dc9efbea22f07975dd6b72bbd4fdbda866fcc97fc9ac87d26d8ebe');
  const [distance, setDistance] = useState(100);
  const [transMode, setTransMode] = useState('1');
  const [transId, setTransId] = useState('12AWGPV7107B1Z1');
  const [transName, setTransName] = useState('trans name');
  const [transDocDt, setTransDocDt] = useState('01/08/2020');
  const [transDocNo, setTransDocNo] = useState('TRAN/DOC/11');
  const [vehNo, setVehNo] = useState('KA12ER1234');
  const [vehType, setVehType] = useState('R');

  // Dynamic Export Shipping Details (ExpShipDtls)
  const [expAddr1, setExpAddr1] = useState('7th block, kuvempu layout');
  const [expAddr2, setExpAddr2] = useState('kuvempu layout');
  const [expLoc, setExpLoc] = useState('Banagalore');
  const [expPin, setExpPin] = useState(562160);
  const [expStcd, setExpStcd] = useState('29');

  // Dynamic Dispatch Details (DispDtls)
  const [dispNm, setDispNm] = useState('ABC company pvt ltd');
  const [dispAddr1, setDispAddr1] = useState('7th block, kuvempu layout');
  const [dispAddr2, setDispAddr2] = useState('kuvempu layout');
  const [dispLoc, setDispLoc] = useState('Banagalore');
  const [dispPin, setDispPin] = useState(562160);
  const [dispStcd, setDispStcd] = useState('29');
  
  // State variables for API headers.
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [gstin, setGstin] = useState('');
  const [userName, setUserName] = useState('');
  const [authToken, setAuthToken] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // State variables for handling API response decryption.
  const [apiResponsePayload, setApiResponsePayload] = useState('');
  const [decryptedApiResponse, setDecryptedApiResponse] = useState('');

  // Memoized JSON payload that updates whenever the Invoice attributes change.
  const invoiceJson = useMemo(() => {
    return JSON.stringify(
      {
        "Irn": irn,
        "Distance": Number(distance),
        "TransMode": transMode,
        "TransId": transId,
        "TransName": transName,
        "TransDocDt": transDocDt,
        "TransDocNo": transDocNo,
        "VehNo": vehNo,
        "VehType": vehType,
        "ExpShipDtls": {
          "Addr1": expAddr1,
          "Addr2": expAddr2,
          "Loc": expLoc,
          "Pin": Number(expPin),
          "Stcd": expStcd
        },
        "DispDtls": {
          "Nm": dispNm,
          "Addr1": dispAddr1,
          "Addr2": dispAddr2,
          "Loc": dispLoc,
          "Pin": Number(dispPin),
          "Stcd": dispStcd
        }
      },
      null,
      2
    );
  }, [irn, distance, transMode, transId, transName, transDocDt, transDocNo, vehNo, vehType, expAddr1, expAddr2, expLoc, expPin, expStcd, dispNm, dispAddr1, dispAddr2, dispLoc, dispPin, dispStcd]);


  // API Endpoint URL
  const API_URL = 'https://api.sandbox.core.irisirp.com/eiewb/v1.03/ewaybill';

  /**
   * Dynamically loads the CryptoJS library from a CDN.
   * This is a standard practice when working in environments without direct module imports.
   */
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.1.1/crypto-js.min.js';
    script.onload = () => {
      console.log("CryptoJS loaded successfully.");
      cryptoJsRef.current = window.CryptoJS;
      setIsCryptoJSLoaded(true);
    };
    script.onerror = () => {
      console.error("Failed to load CryptoJS.");
      setError("Failed to load the encryption library. Please check your network connection.");
    };
    document.head.appendChild(script);

    // Cleanup function to remove the script on unmount.
    return () => {
      document.head.removeChild(script);
    };
  }, []);

  /**
   * Converts the invoice JSON into a Base64 string and updates the state.
   */
  const handleBase64Conversion = useCallback(() => {
    if (!isCryptoJSLoaded || !cryptoJsRef.current) {
      setError("Encryption library not loaded yet.");
      return;
    }
    try {
      // Validate that the JSON is well-formed before attempting conversion
      JSON.parse(invoiceJson);
      const crypto = cryptoJsRef.current;
      const base64String = crypto.enc.Utf8.parse(invoiceJson).toString(crypto.enc.Base64);
      setBase64EncodedJson(base64String);
      setError(null);
    } catch (err) {
      setError(`Base64 conversion failed. Please check if your JSON is valid. Error: ${err.message}.`);
      console.error("Base64 Conversion Error:", err);
    }
  }, [invoiceJson, isCryptoJSLoaded]);


  /**
   * Encrypts the already-converted Base64 string using the provided SEK.
   */
  const encryptPayload = useCallback(() => {
    if (!isCryptoJSLoaded || !cryptoJsRef.current) {
      setError("Encryption library not loaded yet.");
      return;
    }
    if (!base64EncodedJson || !sek) {
      setError('Base64-encoded JSON and SEK are required for encryption. Please convert to Base64 first.');
      return;
    }

    try {
      const crypto = cryptoJsRef.current;
      
      // Step 1: Parse the key from Base64.
      const aesKey = crypto.enc.Base64.parse(sek);
      
      // Step 2: Convert the Base64 string data into a WordArray for encryption.
      // This is the step you requested to implement.
      const dataWordArray = crypto.enc.Utf8.parse(base64EncodedJson);

      // Step 3: Encrypt the WordArray with AES.
      const encrypted = crypto.AES.encrypt(dataWordArray, aesKey, {
        mode: crypto.mode.ECB,
        padding: crypto.pad.Pkcs7
      });
      
      // Step 4: Convert the encrypted data to a final Base64 string payload.
      const encryptedBase64 = encrypted.toString();
      setEncryptedPayload(encryptedBase64);
      setError(null);

    } catch (err) {
      setError(`Encryption failed: ${err.message}.`);
      console.error("Encryption Error:", err);
    }
  }, [base64EncodedJson, sek, isCryptoJSLoaded]);


  /**
   * Decrypts the encrypted payload from the API response and displays it.
   */
  const handleDecryptApiResponse = useCallback(() => {
    if (!isCryptoJSLoaded || !cryptoJsRef.current) {
      setError("Encryption library not loaded yet.");
      return;
    }
    if (!apiResponsePayload || !sek) {
      setError('API response payload and SEK are required for decryption.');
      return;
    }

    try {
      const crypto = cryptoJsRef.current;
      
      // Step 1: Parse the key from Base64.
      const aesKey = crypto.enc.Base64.parse(sek);
      
      // Step 2: Parse the API response payload from Base64 into a WordArray.
      // This step makes decryption consistent with encryption.
      const dataWordArray = crypto.enc.Base64.parse(apiResponsePayload);

      // Step 3: Decrypt the API payload.
      const decrypted = crypto.AES.decrypt(dataWordArray, aesKey, {
        mode: crypto.mode.ECB,
        padding: crypto.pad.Pkcs7
      });
      
      // Step 4: Convert the decrypted data to a UTF-8 string.
      const originalJson = decrypted.toString(crypto.enc.Utf8);
      
      // Attempt to pretty-print the JSON if it's valid.
      try {
        setDecryptedApiResponse(JSON.stringify(JSON.parse(originalJson), null, 2));
      } catch (e) {
        setDecryptedApiResponse(originalJson); // Fallback if it's not valid JSON.
      }
      
      setError(null);

    } catch (err) {
      setError(`API response decryption failed: ${err.message}.`);
      console.error("API Response Decryption Error:", err);
    }
  }, [apiResponsePayload, sek, isCryptoJSLoaded]);

  /**
   * Handles posting the encrypted payload to the API endpoint.
   */
  const handlePostToApi = useCallback(async () => {
    if (!encryptedPayload) {
      setError("No encrypted payload to send. Please encrypt first.");
      return;
    }
    if (!clientId || !clientSecret || !gstin || !userName || !authToken) {
      setError("Please fill in all API header fields.");
      return;
    }

    setIsLoading(true);
    setApiResponse(null);
    setApiResponsePayload(''); // Clear previous response payload

    try {
      console.log("Attempting to post to API...");
      console.log("Request Headers:", {
        'Content-Type': 'application/json',
        'client_id': clientId,
        'client_secret': clientSecret,
        'Gstin': gstin,
        'user_name': userName,
        'AuthToken': authToken,
      });
      console.log("Request Body:", { data: encryptedPayload });

      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'client_id': clientId,
          'client_secret': clientSecret,
          'Gstin': gstin,
          'user_name': userName,
          'AuthToken': authToken,
        },
        // The API expects a JSON body with the encrypted payload inside a 'data' key.
        body: JSON.stringify({ data: encryptedPayload }),
      });

      const result = await response.json();
      setApiResponse(result);

      if (!response.ok) {
        throw new Error(result.message || `API request failed with status: ${response.status}`);
      }

      // If the API returns a 'data' field, set it for decryption.
      if (result.data) {
        setApiResponsePayload(result.data);
      }
      setError(null);
    } catch (err) {
      // More specific error handling to differentiate network errors
      if (err instanceof TypeError && err.message === 'Failed to fetch') {
        setError('Network Error: Failed to connect to the API. This could be due to a poor internet connection, the API server being down, or a CORS policy issue.');
        console.error("API Error: Network/CORS issue.", err);
      } else {
        setError(`API request failed: ${err.message}.`);
        console.error("API Error:", err);
      }
    } finally {
      setIsLoading(false);
    }
  }, [encryptedPayload, clientId, clientSecret, gstin, userName, authToken]);

  // Memoized CSS classes for performance.
  const appContainerClasses = useMemo(() => "min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4", []);
  const mainCardClasses = useMemo(() => "w-full max-w-4xl bg-slate-800 rounded-3xl shadow-[0_20px_50px_-15px_rgba(0,0,0,0.5)] p-10 space-y-8 text-white border border-slate-700", []);
  const titleClasses = useMemo(() => "text-4xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-cyan-500", []);
  const labelClasses = useMemo(() => "text-slate-300 font-medium text-sm", []);
  const inputClasses = useMemo(() => "mt-1 block w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all", []);
  const buttonClasses = useMemo(() => "w-full px-6 py-4 rounded-xl font-bold shadow-lg transform hover:-translate-y-1 transition-all duration-300 ease-in-out", []);
  const resultBoxClasses = useMemo(() => "bg-slate-700/50 backdrop-blur-sm p-6 rounded-xl border border-slate-600 shadow-inner", []);
  const resultTitleClasses = useMemo(() => "text-lg font-bold text-slate-200 mb-2", []);
  const resultPreClasses = useMemo(() => "overflow-auto max-h-96 text-sm", []);
  const resultCodeClasses = useMemo(() => "block p-4 bg-slate-800 rounded-lg font-mono break-all", []);
  const errorBoxClasses = useMemo(() => "bg-red-900/40 p-6 rounded-xl border border-red-700 text-red-300 font-medium", []);

  return (
    <div className={appContainerClasses}>
      <div className={mainCardClasses}>
        <div className="text-center">
          <h2 className={titleClasses}>Crypto with API Post</h2>
          <p className="mt-2 text-slate-400">Perform cryptographic operations and post the result to an API.</p>
        </div>
        
        {/* Input section */}
        <div className="space-y-6">
          <label className="block">
            <span className={labelClasses}>Shared Encryption Key (SEK) in Base64</span>
            <input
              type="text"
              value={sek}
              onChange={(e) => setSek(e.target.value)}
              className={inputClasses}
            />
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
            <label className="block">
              <span className={labelClasses}>IRN</span>
              <input type="text" value={irn} onChange={(e) => setIrn(e.target.value)} className={inputClasses} />
            </label>
            <label className="block">
              <span className={labelClasses}>Distance</span>
              <input type="number" value={distance} onChange={(e) => setDistance(e.target.value)} className={inputClasses} />
            </label>
            <label className="block">
              <span className={labelClasses}>Trans Mode</span>
              <input type="text" value={transMode} onChange={(e) => setTransMode(e.target.value)} className={inputClasses} />
            </label>
            <label className="block">
              <span className={labelClasses}>Trans ID</span>
              <input type="text" value={transId} onChange={(e) => setTransId(e.target.value)} className={inputClasses} />
            </label>
            <label className="block">
              <span className={labelClasses}>Trans Name</span>
              <input type="text" value={transName} onChange={(e) => setTransName(e.target.value)} className={inputClasses} />
            </label>
            <label className="block">
              <span className={labelClasses}>Trans Doc Date</span>
              <input type="text" value={transDocDt} onChange={(e) => setTransDocDt(e.target.value)} className={inputClasses} />
            </label>
            <label className="block">
              <span className={labelClasses}>Trans Doc No.</span>
              <input type="text" value={transDocNo} onChange={(e) => setTransDocNo(e.target.value)} className={inputClasses} />
            </label>
            <label className="block">
              <span className={labelClasses}>Vehicle No.</span>
              <input type="text" value={vehNo} onChange={(e) => setVehNo(e.target.value)} className={inputClasses} />
            </label>
            <label className="block">
              <span className={labelClasses}>Vehicle Type</span>
              <input type="text" value={vehType} onChange={(e) => setVehType(e.target.value)} className={inputClasses} />
            </label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-700/50 p-6 rounded-xl border border-slate-600">
              <h4 className="text-lg font-semibold mb-4 text-emerald-300">Export Shipping Details</h4>
              <div className="space-y-4">
                <label className="block">
                  <span className={labelClasses}>Address 1</span>
                  <input type="text" value={expAddr1} onChange={(e) => setExpAddr1(e.target.value)} className={inputClasses} />
                </label>
                <label className="block">
                  <span className={labelClasses}>Address 2</span>
                  <input type="text" value={expAddr2} onChange={(e) => setExpAddr2(e.target.value)} className={inputClasses} />
                </label>
                <label className="block">
                  <span className={labelClasses}>Location</span>
                  <input type="text" value={expLoc} onChange={(e) => setExpLoc(e.target.value)} className={inputClasses} />
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <label className="block">
                    <span className={labelClasses}>Pin Code</span>
                    <input type="number" value={expPin} onChange={(e) => setExpPin(e.target.value)} className={inputClasses} />
                  </label>
                  <label className="block">
                    <span className={labelClasses}>State Code</span>
                    <input type="text" value={expStcd} onChange={(e) => setExpStcd(e.target.value)} className={inputClasses} />
                  </label>
                </div>
              </div>
            </div>
            <div className="bg-slate-700/50 p-6 rounded-xl border border-slate-600">
              <h4 className="text-lg font-semibold mb-4 text-cyan-300">Dispatch Details</h4>
              <div className="space-y-4">
                <label className="block">
                  <span className={labelClasses}>Name</span>
                  <input type="text" value={dispNm} onChange={(e) => setDispNm(e.target.value)} className={inputClasses} />
                </label>
                <label className="block">
                  <span className={labelClasses}>Address 1</span>
                  <input type="text" value={dispAddr1} onChange={(e) => setDispAddr1(e.target.value)} className={inputClasses} />
                </label>
                <label className="block">
                  <span className={labelClasses}>Address 2</span>
                  <input type="text" value={dispAddr2} onChange={(e) => setDispAddr2(e.target.value)} className={inputClasses} />
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <label className="block">
                    <span className={labelClasses}>Location</span>
                    <input type="text" value={dispLoc} onChange={(e) => setDispLoc(e.target.value)} className={inputClasses} />
                  </label>
                  <label className="block">
                    <span className={labelClasses}>Pin Code</span>
                    <input type="number" value={dispPin} onChange={(e) => setDispPin(e.target.value)} className={inputClasses} />
                  </label>
                  <label className="block col-span-2">
                    <span className={labelClasses}>State Code</span>
                    <input type="text" value={dispStcd} onChange={(e) => setDispStcd(e.target.value)} className={inputClasses} />
                  </label>
                </div>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="block">
              <span className={labelClasses}>Client ID</span>
              <input type="text" value={clientId} onChange={(e) => setClientId(e.target.value)} className={inputClasses} />
            </label>
            <label className="block">
              <span className={labelClasses}>Client Secret</span>
              <input type="text" value={clientSecret} onChange={(e) => setClientSecret(e.target.value)} className={inputClasses} />
            </label>
            <label className="block">
              <span className={labelClasses}>GSTIN</span>
              <input type="text" value={gstin} onChange={(e) => setGstin(e.target.value)} className={inputClasses} />
            </label>
            <label className="block">
              <span className={labelClasses}>User Name</span>
              <input type="text" value={userName} onChange={(e) => setUserName(e.target.value)} className={inputClasses} />
            </label>
            <label className="block lg:col-span-2">
              <span className={labelClasses}>Auth Token</span>
              <input type="text" value={authToken} onChange={(e) => setAuthToken(e.target.value)} className={inputClasses} />
            </label>
          </div>
          <label className="block">
            <span className={labelClasses}>Encrypted API Response Payload</span>
            <textarea
              value={apiResponsePayload}
              onChange={(e) => setApiResponsePayload(e.target.value)}
              placeholder="Paste the 'data' field from an API response here to decrypt it..."
              className={`h-24 font-mono text-sm ${inputClasses}`}
            />
          </label>
        </div>

        {/* Action buttons */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <button 
            onClick={handleBase64Conversion}
            className={`${buttonClasses} bg-gradient-to-r from-yellow-500 to-orange-600 text-white shadow-yellow-500/30 hover:shadow-orange-500/40`}
          >
            Convert to Base64
          </button>
          <button 
            onClick={encryptPayload}
            className={`${buttonClasses} bg-gradient-to-r from-emerald-500 to-cyan-600 text-white shadow-emerald-500/30 hover:shadow-cyan-500/40`}
          >
            Encrypt Payload
          </button>
          <button 
            onClick={handlePostToApi}
            className={`${buttonClasses} bg-gradient-to-r from-red-500 to-pink-600 text-white shadow-red-500/30 hover:shadow-pink-500/40`}
            disabled={isLoading}
          >
            {isLoading ? 'Posting...' : 'Post to API'}
          </button>
          <button 
            onClick={handleDecryptApiResponse}
            className={`${buttonClasses} md:col-span-2 lg:col-span-2 bg-gradient-to-r from-teal-500 to-blue-600 text-white shadow-teal-500/30 hover:shadow-blue-500/40`}
          >
            Decrypt API Response
          </button>
        </div>

        {/* Results section */}
        <div className={resultBoxClasses}>
            <h3 className={resultTitleClasses}>Current Invoice JSON</h3>
            <pre className={resultPreClasses}>
                <code className={`${resultCodeClasses} text-slate-300`}>
                    {invoiceJson}
                </code>
            </pre>
        </div>
        {base64EncodedJson && (
            <div className={resultBoxClasses}>
                <h3 className={resultTitleClasses}>1. Encoded Base64 JSON</h3>
                <pre className={resultPreClasses}>
                <code className={`${resultCodeClasses} text-orange-300`}>
                    {base64EncodedJson}
                </code>
                </pre>
            </div>
        )}

        {encryptedPayload && (
          <div className={resultBoxClasses}>
            <h3 className={resultTitleClasses}>2. Encrypted Base64 Payload</h3>
            <pre className={resultPreClasses}>
              <code className={`${resultCodeClasses} text-emerald-300`}>
                {encryptedPayload}
              </code>
            </pre>
          </div>
        )}

        {apiResponse && (
          <div className={resultBoxClasses}>
            <h3 className={resultTitleClasses}>3. API Response</h3>
            <pre className={resultPreClasses}>
              <code className={`${resultCodeClasses} text-pink-300`}>
                {JSON.stringify(apiResponse, null, 2)}
              </code>
            </pre>
          </div>
        )}
        
        {decryptedApiResponse && (
          <div className={resultBoxClasses}>
            <h3 className={resultTitleClasses}>4. Decrypted API Response</h3>
            <pre className={resultPreClasses}>
              <code className={`${resultCodeClasses} text-blue-300`}>
                {decryptedApiResponse}
              </code>
            </pre>
          </div>
        )}
        
        {error && (
          <div className={errorBoxClasses}>
            <h3 className="text-lg font-bold mb-2">Error:</h3>
            <p>{error}</p>
          </div>
        )}
      </div>
    </div>
  );
}
