import React, { createContext, useReducer, useContext } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Initial state
const initialState = {
  isAvailable: false,
  isConfigured: false,
  isTranscribing: false,
  isTranslating: false,
  enableTranscription: true,
  enableTranslation: false,
  targetLanguage: "es",
  transcription: "",
  translations: [],
  sentiment: null,
  keyPhrases: [],
  errors: [],
  lastUpdated: null,
  settings: {
    autoStartTranscription: true,
    saveTranscripts: true,
    languageDetection: true,
    profanityFilter: true,
    realTimeProcessing: true,
  },
};

// Action types
const SET_AZURE_STATUS = "SET_AZURE_STATUS";
const SET_TRANSCRIPTION_ENABLED = "SET_TRANSCRIPTION_ENABLED";
const SET_TRANSLATION_ENABLED = "SET_TRANSLATION_ENABLED";
const SET_TARGET_LANGUAGE = "SET_TARGET_LANGUAGE";
const ADD_TRANSCRIPTION = "ADD_TRANSCRIPTION";
const ADD_TRANSLATION = "ADD_TRANSLATION";
const SET_SENTIMENT = "SET_SENTIMENT";
const SET_KEY_PHRASES = "SET_KEY_PHRASES";
const ADD_ERROR = "ADD_ERROR";
const CLEAR_TRANSCRIPTIONS = "CLEAR_TRANSCRIPTIONS";
const UPDATE_SETTINGS = "UPDATE_SETTINGS";
const RESET_AZURE = "RESET_AZURE";

// Reducer
const azureReducer = (state, action) => {
  switch (action.type) {
    case SET_AZURE_STATUS:
      return {
        ...state,
        isAvailable: action.payload.isAvailable,
        isConfigured: action.payload.isConfigured || state.isConfigured,
        lastUpdated: new Date().toISOString(),
      };

    case SET_TRANSCRIPTION_ENABLED:
      return {
        ...state,
        enableTranscription: action.payload.enabled,
      };

    case SET_TRANSLATION_ENABLED:
      return {
        ...state,
        enableTranslation: action.payload.enabled,
      };

    case SET_TARGET_LANGUAGE:
      return {
        ...state,
        targetLanguage: action.payload.language,
      };

    case ADD_TRANSCRIPTION:
      const newTranscription = state.transcription
        ? `${state.transcription} ${action.payload.text}`
        : action.payload.text;

      return {
        ...state,
        transcription: newTranscription,
        isTranscribing: !action.payload.isFinal,
        lastUpdated: new Date().toISOString(),
      };

    case ADD_TRANSLATION:
      const newTranslation = {
        id: Date.now().toString(),
        original: action.payload.original,
        translated: action.payload.translated,
        language: action.payload.targetLanguage,
        timestamp: new Date().toISOString(),
        isFinal: action.payload.isFinal,
      };

      return {
        ...state,
        translations: [...state.translations, newTranslation].slice(-50),
        isTranslating: !action.payload.isFinal,
        lastUpdated: new Date().toISOString(),
      };

    case SET_SENTIMENT:
      return {
        ...state,
        sentiment: action.payload.sentiment,
        lastUpdated: new Date().toISOString(),
      };

    case SET_KEY_PHRASES:
      return {
        ...state,
        keyPhrases: action.payload.phrases,
        lastUpdated: new Date().toISOString(),
      };

    case ADD_ERROR:
      return {
        ...state,
        errors: [
          ...state.errors,
          {
            id: Date.now().toString(),
            message: action.payload.message,
            type: action.payload.type,
            timestamp: new Date().toISOString(),
          },
        ].slice(-20),
      };

    case CLEAR_TRANSCRIPTIONS:
      return {
        ...state,
        transcription: "",
        translations: [],
        sentiment: null,
        keyPhrases: [],
      };

    case UPDATE_SETTINGS:
      return {
        ...state,
        settings: {
          ...state.settings,
          ...action.payload.settings,
        },
      };

    case RESET_AZURE:
      return initialState;

    default:
      return state;
  }
};

// Create context
export const AzureContext = createContext();

// Provider component
export const AzureProvider = ({ children }) => {
  const [state, dispatch] = useReducer(azureReducer, initialState);

  // Load saved settings
  const loadSettings = async () => {
    try {
      const savedSettings = await AsyncStorage.getItem(
        "@hearclear_azure_settings",
      );
      if (savedSettings) {
        const parsedSettings = JSON.parse(savedSettings);
        dispatch({
          type: UPDATE_SETTINGS,
          payload: { settings: parsedSettings },
        });
      }
    } catch (error) {
      console.error("Failed to load Azure settings:", error);
    }
  };

  // Save settings
  const saveSettings = async (settings) => {
    try {
      await AsyncStorage.setItem(
        "@hearclear_azure_settings",
        JSON.stringify(settings),
      );
      dispatch({
        type: UPDATE_SETTINGS,
        payload: { settings },
      });
    } catch (error) {
      console.error("Failed to save Azure settings:", error);
    }
  };

  // Clear all transcriptions
  const clearAllTranscriptions = () => {
    dispatch({ type: CLEAR_TRANSCRIPTIONS });
  };

  // Add transcription
  const addTranscription = (text, isFinal = true) => {
    dispatch({
      type: ADD_TRANSCRIPTION,
      payload: { text, isFinal },
    });
  };

  // Add translation
  const addTranslation = (
    original,
    translated,
    targetLanguage,
    isFinal = true,
  ) => {
    dispatch({
      type: ADD_TRANSLATION,
      payload: { original, translated, targetLanguage, isFinal },
    });
  };

  // Set Azure availability
  const setAzureStatus = (isAvailable, isConfigured = true) => {
    dispatch({
      type: SET_AZURE_STATUS,
      payload: { isAvailable, isConfigured },
    });
  };

  // Set sentiment result
  const setSentimentResult = (sentiment) => {
    dispatch({
      type: SET_SENTIMENT,
      payload: { sentiment },
    });
  };

  // Set key phrases
  const setKeyPhrases = (phrases) => {
    dispatch({
      type: SET_KEY_PHRASES,
      payload: { phrases },
    });
  };

  const value = {
    state,
    actions: {
      loadSettings,
      saveSettings,
      clearAllTranscriptions,
      addTranscription,
      addTranslation,
      setAzureStatus,
      setSentimentResult,
      setKeyPhrases,
    },
  };

  // Load settings on mount
  React.useEffect(() => {
    loadSettings();
  }, []);

  return (
    <AzureContext.Provider value={value}>{children}</AzureContext.Provider>
  );
};

// Custom hook to use Azure context
export const useAzureContext = () => {
  const context = useContext(AzureContext);
  if (!context) {
    throw new Error("useAzureContext must be used within an AzureProvider");
  }
  return context;
};