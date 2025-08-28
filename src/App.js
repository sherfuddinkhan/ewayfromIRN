import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';

// Main application component
export default function App() {
  const cryptoJsRef = useRef(null);
  const [isCryptoJSLoaded, setIsCryptoJSLoaded] = useState(false);

  // State for encryption and API interaction
  const [sek, setSek] = useState('AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=');
  const [base64Json, setBase64Json] = useState('');
  const [encryptedData, setEncryptedData] = useState('');
  const [combinedPayload, setCombinedPayload] = useState('');
  const [apiResponse, setApiResponse] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // E-Way Bill payload fields with default values for easy testing
  const [irn, setIrn] = useState('ba379ace397f3a23b06ddf75c3fd72b12d7790eceea0ff553dee886984296bc7');
  const [transId, setTransId] = useState('12AWGPV7107B1Z1');
  const [transMode, setTransMode] = useState('1');
  const [transDocNo, setTransDocNo] = useState('DOC01');
  const [transDocDt, setTransDocDt] = useState('21/08/2025');
  const [vehNo, setVehNo] = useState('ka123456666');
  const [distance, setDistance] = useState('100');
  const [vehType, setVehType] = useState('R');
  const [transName, setTransName] = useState('XYZ EXPORTS');

  const [dispNm, setDispNm] = useState('ABC company pvt ltd');
  const [dispAddr1, setDispAddr1] = useState('7th block, kuvempu layout');
  const [dispAddr2, setDispAddr2] = useState('kuvempu layout');
  const [dispLoc, setDispLoc] = useState('Bangalore');
  const [dispPin, setDispPin] = useState('500004');
  const [dispStcd, setDispStcd] = useState('36');

  const [expShipAddr1, setExpShipAddr1] = useState('7th block, kuvempu layout');
  const [expShipAddr2, setExpShipAddr2] = useState('kuvempu layout');
  const [expShipLoc, setExpShipLoc] = useState('Bangalore');
  const [expShipPin, setExpShipPin] = useState('562160');
  const [expShipStcd, setExpShipStcd] = useState('29');

  // API authentication fields
  const [clientId, setClientId] = useState('Your_Client_Id');
  const [clientSecret, setClientSecret] = useState('Your_Client_Secret');
  const [gstin, setGstin] = useState('Your_Gstin');
  const [userName, setUserName] = useState('Your_Username');
  const [authToken, setAuthToken] = useState('Your_Auth_Token');

  // Response handling
  const [apiResponsePayload, setApiResponsePayload] = useState('');
  const [decryptedApiResponse, setDecryptedApiResponse] = useState('');

  // Memoized E-Way Bill JSON payload to avoid re-creation on every render
  const invoiceJson = useMemo(
    () =>
      JSON.stringify(
        {
          Irn: irn,
          Distance: Number(distance),
          TransMode: transMode,
          TransId: transId,
          TransName: transName,
          TransDocDt: transDocDt,
          TransDocNo: transDocNo,
          VehNo: vehNo,
          VehType: vehType,
          ExpShipDtls: {
            Addr1: expShipAddr1,
            Addr2: expShipAddr2,
            Loc: expShipLoc,
            Pin: Number(expShipPin),
            Stcd: expShipStcd,
          },
          DispDtls: {
            Nm: dispNm,
            Addr1: dispAddr1,
            Addr2: dispAddr2,
            Loc: dispLoc,
            Pin: Number(dispPin),
            Stcd: dispStcd,
          },
        },
        null,
        2
      ),
    [
      irn, distance, transMode, transId, transName, transDocDt, transDocNo, vehNo, vehType,
      expShipAddr1, expShipAddr2, expShipLoc, expShipPin, expShipStcd,
      dispNm, dispAddr1, dispAddr2, dispLoc, dispPin, dispStcd,
    ]
  );

  // API URL - using a sandbox URL as an example
  const API_URL = 'https://api.sandbox.core.irisirp.com/eiewb/v1.03/ewaybill';

  // Effect to dynamically load the CryptoJS library from a CDN
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.1.1/crypto-js.min.js';
    script.onload = () => {
      // Once loaded, set the ref and state to indicate readiness
      cryptoJsRef.current = window.CryptoJS;
      setIsCryptoJSLoaded(true);
    };
    script.onerror = () => setError('Failed to load encryption library.');
    document.head.appendChild(script);
    return () => document.head.removeChild(script);
  }, []);

  // Memoized function to validate form inputs
  const validateInputs = useCallback(() => {
    const isValidDate = /^\d{2}\/\d{2}\/\d{4}$/.test(transDocDt);
    const isValidDistance = Number(distance) >= 0;
    
    let valid = true;
    if (!isValidDate) {
      setError('Invalid date format for Trans Doc Date (DD/MM/YYYY).');
      valid = false;
    }
    if (!isValidDistance) {
      setError('Distance must be a positive number or zero.');
      valid = false;
    }
    
    // Clear error if all validations pass
    if (valid) setError(null);
    return valid;
  }, [transDocDt, distance]);

  // Use a memoized value for form validity
  const isFormValid = useMemo(() => validateInputs(), [validateInputs]);

  // Handle Base64 conversion
  const handleBase64Conversion = useCallback(() => {
    if (!isFormValid) return;
    try {
      // Correctly encode the URI component before converting to Base64
      const base64 = btoa(encodeURIComponent(invoiceJson).replace(/%([0-9A-F]{2})/g, (match, p1) =>
        String.fromCharCode(`0x${p1}`)
      ));
      if (!base64 || !/^[A-Za-z0-9+/=]+$/.test(base64)) {
        throw new Error('Invalid Base64.');
      }
      setBase64Json(base64);
      setError(null);
    } catch (err) {
      setError(`Base64 conversion failed: ${err.message}`);
    }
  }, [invoiceJson, isFormValid]);

  // Handle encryption of the payload using ECB mode
  const encryptPayload = useCallback(() => {
    if (!isCryptoJSLoaded || !cryptoJsRef.current) {
      setError('Encryption library not loaded.');
      return;
    }
    if (!base64Json || !sek) {
      setError('Base64 JSON and SEK are required.');
      return;
    }
    if (sek.length !== 44 || !/^[A-Za-z0-9+/=]+$/.test(sek)) {
      setError('SEK must be a 44-character Base64 string.');
      return;
    }
    if (!isFormValid) return;

    try {
      const crypto = cryptoJsRef.current;
      const aesKey = crypto.enc.Base64.parse(sek);
      const base64WordArray = crypto.enc.Base64.parse(base64Json);
      
      if (!base64WordArray) {
        throw new Error('Failed to parse Base64 JSON.');
      }

      // Encrypt using ECB mode without an IV
      const encrypted = crypto.AES.encrypt(base64WordArray, aesKey, {
        mode: crypto.mode.ECB,
        padding: crypto.pad.Pkcs7,
      });

      const encryptedBase64 = encrypted.ciphertext.toString(crypto.enc.Base64);
      
      if (!encryptedBase64 || !/^[A-Za-z0-9+/=]+$/.test(encryptedBase64)) {
        throw new Error('Invalid encrypted output.');
      }

      setEncryptedData(encryptedBase64);
      // In ECB mode, the final payload is just the ciphertext
      setCombinedPayload(encryptedBase64); 
      setError(null);
    } catch (err) {
      setError(`Encryption failed: ${err.message}`);
    }
  }, [base64Json, sek, isCryptoJSLoaded, isFormValid]);

  // Handle API response decryption using ECB mode
  const handleDecryptApiResponse = useCallback(() => {
    if (!isCryptoJSLoaded || !cryptoJsRef.current) {
      setError('Encryption library not loaded.');
      return;
    }
    if (!apiResponsePayload || !sek) {
      setError('API payload and SEK are required.');
      return;
    }
    if (sek.length !== 44 || !/^[A-Za-z0-9+/=]+$/.test(sek)) {
      setError('SEK must be a 44-character Base64 string.');
      return;
    }
    if (!isFormValid) return;

    try {
      const crypto = cryptoJsRef.current;
      const aesKey = crypto.enc.Base64.parse(sek);
      
      // The API response payload is the ciphertext
      const payloadWordArray = crypto.enc.Base64.parse(apiResponsePayload);

      // Decrypt using ECB mode without an IV
      const decrypted = crypto.AES.decrypt(
        { ciphertext: payloadWordArray },
        aesKey,
        {
          mode: crypto.mode.ECB,
          padding: crypto.pad.Pkcs7,
        }
      );
      
      const decryptedText = decrypted.toString(crypto.enc.Utf8);
      
      try {
        // Attempt to parse the decrypted text as Base64 encoded JSON
        const decodedAndParsed = JSON.parse(atob(decryptedText));
        setDecryptedApiResponse(JSON.stringify(decodedAndParsed, null, 2));
      } catch (e) {
        // Fallback to displaying the raw decrypted text if it's not valid JSON
        setDecryptedApiResponse(decryptedText);
      }
      setError(null);
    } catch (err) {
      setError(`Decryption failed: ${err.message}`);
    }
  }, [apiResponsePayload, sek, isCryptoJSLoaded, isFormValid]);

  // Function to post the encrypted data to the API
  const handlePostToApi = useCallback(async () => {
    // We send the combined payload, which is just the encrypted data in ECB mode
    if (!combinedPayload) {
      setError('No encrypted data to send. Please encrypt the payload first.');
      return;
    }
    if (!clientId || !clientSecret || !gstin || !userName || !authToken) {
      setError('All API headers are required.');
      return;
    }
    if (!isFormValid) return;

    setIsLoading(true);
    setApiResponse(null);
    setApiResponsePayload('');

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          client_id: clientId,
          client_secret: clientSecret,
          Gstin: gstin,
          user_name: userName,
          AuthToken: authToken,
        },
        // Send the ECB-encrypted payload in the 'Data' field
        body: JSON.stringify({ Data: combinedPayload }),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result?.message || result?.ErrorDetails?.[0]?.ErrorMessage || `API failed with status: ${response.status}`);
      }
      
      if (result?.Irn) setIrn(result.Irn);
      if (result?.Data) setApiResponsePayload(result.Data);
      setApiResponse(result);
      setError(null);
    } catch (err) {
      setError(`API request failed: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  }, [combinedPayload, clientId, clientSecret, gstin, userName, authToken, isFormValid]);

  // Tailwind CSS classes for a modern, dark UI
  const appContainerClasses = 'min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4';
  const mainCardClasses = 'w-full max-w-5xl bg-slate-800 rounded-3xl shadow-lg p-6 md:p-10 space-y-8 text-white border border-slate-700';
  const titleClasses = 'text-4xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-cyan-500';
  const labelClasses = 'text-slate-300 font-medium text-sm';
  const inputClasses = 'mt-1 block w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500';
  const buttonClasses = 'w-full px-6 py-4 rounded-xl font-bold shadow-lg hover:-translate-y-1 transition-all duration-300';
  const resultBoxClasses = 'bg-slate-700/50 backdrop-blur-sm p-6 rounded-xl border border-slate-600 shadow-inner';
  const resultTitleClasses = 'text-lg font-bold text-slate-200 mb-2';
  const resultPreClasses = 'overflow-auto max-h-96 text-sm';
  const resultCodeClasses = 'block p-4 bg-slate-800 rounded-lg font-mono break-all';
  const errorBoxClasses = 'bg-red-900/40 p-6 rounded-xl border border-red-700 text-red-300 font-medium';

  // Helper function for rendering input fields
  const renderInputField = (label, value, setter, type = 'text', placeholder = '') => (
    <label className="block">
      <span className={labelClasses}>{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => setter(e.target.value)}
        className={inputClasses}
        placeholder={placeholder}
        min={type === 'number' ? '0' : undefined}
      />
    </label>
  );

  return (
    <div className={appContainerClasses}>
      <div className={mainCardClasses}>
        <div className="text-center">
          <h2 className={titleClasses}>E-Way Bill Generator</h2>
          <p className="mt-2 text-slate-400">Correctly handle encryption and decryption for API calls.</p>
        </div>

        <div className="space-y-6">
          <label className="block">
            <span className={labelClasses}>Shared Encryption Key (SEK)</span>
            <input
              type="text"
              value={sek}
              onChange={(e) => setSek(e.target.value)}
              className={inputClasses}
            />
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {renderInputField('IRN', irn, setIrn)}
            {renderInputField('Distance', distance, setDistance, 'number')}
            {renderInputField('Trans Mode', transMode, setTransMode)}
            {renderInputField('Trans ID', transId, setTransId)}
            {renderInputField('Trans Name', transName, setTransName)}
            {renderInputField('Trans Doc Date (DD/MM/YYYY)', transDocDt, setTransDocDt)}
            {renderInputField('Trans Doc No.', transDocNo, setTransDocNo)}
            {renderInputField('Vehicle No.', vehNo, setVehNo)}
            {renderInputField('Vehicle Type', vehType, setVehType)}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-700/50 p-6 rounded-xl border border-slate-600">
              <h4 className="text-lg font-semibold mb-4 text-emerald-300">Export Shipping Details</h4>
              <div className="space-y-4">
                {renderInputField('Address 1', expShipAddr1, setExpShipAddr1)}
                {renderInputField('Address 2', expShipAddr2, setExpShipAddr2)}
                {renderInputField('Location', expShipLoc, setExpShipLoc)}
                <div className="grid grid-cols-2 gap-4">
                  {renderInputField('Pin Code', expShipPin, setExpShipPin, 'number')}
                  {renderInputField('State Code', expShipStcd, setExpShipStcd)}
                </div>
              </div>
            </div>
            <div className="bg-slate-700/50 p-6 rounded-xl border border-slate-600">
              <h4 className="text-lg font-semibold mb-4 text-cyan-300">Dispatch Details</h4>
              <div className="space-y-4">
                {renderInputField('Name', dispNm, setDispNm)}
                {renderInputField('Address 1', dispAddr1, setDispAddr1)}
                {renderInputField('Address 2', dispAddr2, setDispAddr2)}
                <div className="grid grid-cols-2 gap-4">
                  {renderInputField('Location', dispLoc, setDispLoc)}
                  {renderInputField('Pin Code', dispPin, setDispPin, 'number')}
                </div>
                {renderInputField('State Code', dispStcd, setDispStcd)}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {renderInputField('Client ID', clientId, setClientId, 'text', 'Your Client ID')}
            {renderInputField('Client Secret', clientSecret, setClientSecret, 'text', 'Your Client Secret')}
            {renderInputField('GSTIN', gstin, setGstin, 'text', 'Your GSTIN')}
            {renderInputField('User Name', userName, setUserName, 'text', 'Your Username')}
            <label className="block lg:col-span-2">
              <span className={labelClasses}>Auth Token</span>
              <input
                type="text"
                value={authToken}
                onChange={(e) => setAuthToken(e.target.value)}
                className={inputClasses}
                placeholder="Your Auth Token"
              />
            </label>
          </div>
          <label className="block">
            <span className={labelClasses}>API Response Payload</span>
            <textarea
              value={apiResponsePayload}
              onChange={(e) => setApiResponsePayload(e.target.value)}
              placeholder="Paste the 'Data' field from the API response to decrypt..."
              className={`h-24 font-mono text-sm ${inputClasses}`}
            />
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            onClick={handleBase64Conversion}
            className={`${buttonClasses} bg-yellow-600 text-white hover:bg-yellow-700 ${!isFormValid ? 'opacity-50 cursor-not-allowed' : ''}`}
            disabled={!isFormValid}
          >
            Convert to Base64
          </button>
          <button
            onClick={encryptPayload}
            className={`${buttonClasses} bg-emerald-600 text-white hover:bg-emerald-700 ${(!base64Json || !sek || !isFormValid) ? 'opacity-50 cursor-not-allowed' : ''}`}
            disabled={!base64Json || !sek || !isFormValid}
          >
            Encrypt Payload
          </button>
          <button
            onClick={handlePostToApi}
            className={`${buttonClasses} bg-red-600 text-white hover:bg-red-700 ${(isLoading || !combinedPayload || !isFormValid) ? 'opacity-50 cursor-not-allowed' : ''}`}
            disabled={isLoading || !combinedPayload || !isFormValid}
          >
            {isLoading ? 'Posting...' : 'Post to API'}
          </button>
          <button
            onClick={handleDecryptApiResponse}
            className={`${buttonClasses} md:col-span-2 lg:col-span-2 bg-teal-600 text-white hover:bg-teal-700 ${(!apiResponsePayload || !sek || !isFormValid) ? 'opacity-50 cursor-not-allowed' : ''}`}
            disabled={!apiResponsePayload || !sek || !isFormValid}
          >
            Decrypt Response
          </button>
        </div>

        <div className="space-y-4">
          <div className={resultBoxClasses}>
            <h3 className={resultTitleClasses}>Invoice JSON</h3>
            <pre className={resultPreClasses}>
              <code className={`${resultCodeClasses} text-slate-300`}>
                {invoiceJson}
              </code>
            </pre>
          </div>
          {base64Json && (
            <div className={resultBoxClasses}>
              <h3 className={resultTitleClasses}>Base64 Encoded</h3>
              <pre className={resultPreClasses}>
                <code className={`${resultCodeClasses} text-orange-300`}>
                  {base64Json}
                </code>
              </pre>
            </div>
          )}
          {encryptedData && (
            <div className={resultBoxClasses}>
              <h3 className={resultTitleClasses}>Encrypted Ciphertext</h3>
              <pre className={resultPreClasses}>
                <code className={`${resultCodeClasses} text-emerald-300`}>
                  {encryptedData}
                </code>
              </pre>
            </div>
          )}
          {combinedPayload && (
            <div className={resultBoxClasses}>
              <h3 className={resultTitleClasses}>Final API Payload</h3>
              <pre className={resultPreClasses}>
                <code className={`${resultCodeClasses} text-sky-300`}>
                  {combinedPayload}
                </code>
              </pre>
            </div>
          )}
          {apiResponse && (
            <div className={resultBoxClasses}>
              <h3 className={resultTitleClasses}>Raw API Response</h3>
              <pre className={resultPreClasses}>
                <code className={`${resultCodeClasses} text-pink-300`}>
                  {JSON.stringify(apiResponse, null, 2)}
                </code>
              </pre>
            </div>
          )}
          {decryptedApiResponse && (
            <div className={resultBoxClasses}>
              <h3 className={resultTitleClasses}>Decrypted API Response</h3>
              <pre className={resultPreClasses}>
                <code className={`${resultCodeClasses} text-blue-300`}>
                  {decryptedApiResponse}
                </code>
              </pre>
            </div>
          )}
          {error && (
            <div className={errorBoxClasses}>
              <h3 className="text-lg font-bold mb-2">Error</h3>
              <p>{error}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}