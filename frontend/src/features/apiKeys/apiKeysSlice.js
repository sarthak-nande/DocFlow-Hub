import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import axios from 'axios';
import axiosInstance, { fetchCsrfToken } from '../../api/axiosInstance';

const externalApiClient = axios.create({ baseURL: '/api/v1' });

function getRequestError(error, fallback) {
  return error.response?.data?.message || error.response?.data || error.message || fallback;
}

function getKeyList(data) {
  const keys = Array.isArray(data) ? data : data?.object || data?.data;
  if (!Array.isArray(keys)) {
    throw new Error('The API returned an unexpected key list.');
  }

  return keys.map((key) => ({
    id: key.id || key._id,
    name: key.name,
    keyPrefix: key.keyPrefix,
    active: key.active,
    createdAt: key.createdAt,
    lastUsedAt: key.lastUsedAt,
    expiresAt: key.expiresAt,
  }));
}

export const fetchApiKeys = createAsyncThunk(
  'apiKeys/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get('/keys', { baseURL: '/api' });
      return getKeyList(response.data);
    } catch (error) {
      return rejectWithValue(getRequestError(error, 'Failed to load API keys.'));
    }
  },
);

export const generateApiKey = createAsyncThunk(
  'apiKeys/generate',
  async (name, { rejectWithValue }) => {
    try {
      await fetchCsrfToken();
      const response = await axiosInstance.post('/keys/generate', null, {
        baseURL: '/api',
        params: { name: name.trim() },
      });
      const apiKey = response.data?.apiKey;
      if (!apiKey) {
        throw new Error('The server did not return the generated API key.');
      }

      return apiKey;
    } catch (error) {
      return rejectWithValue(getRequestError(error, 'Failed to generate API key.'));
    }
  },
);

export const revokeApiKey = createAsyncThunk(
  'apiKeys/revoke',
  async (id, { rejectWithValue }) => {
    try {
      await fetchCsrfToken();
      await axiosInstance.delete(`/keys/${encodeURIComponent(id)}`, { baseURL: '/api' });
      return id;
    } catch (error) {
      return rejectWithValue({
        id,
        message: getRequestError(error, 'Failed to revoke API key.'),
      });
    }
  },
);

export const testApiKey = createAsyncThunk(
  'apiKeys/test',
  async (apiKey, { rejectWithValue }) => {
    const startedAt = performance.now();
    try {
      const response = await externalApiClient.get('/external/documents', {
        params: { page: 0, size: 20 },
        headers: { 'X-API-Key': apiKey.trim() },
      });
      return {
        ok: true,
        status: response.status,
        duration: Math.round(performance.now() - startedAt),
        data: response.data,
      };
    } catch (error) {
      return rejectWithValue({
        ok: false,
        status: error.response?.status || 'Network error',
        duration: Math.round(performance.now() - startedAt),
        data: error.response?.data || { message: error.message },
      });
    }
  },
);

const initialState = {
  keys: [],
  keysLoading: false,
  keysError: null,
  generating: false,
  generateError: null,
  generatedKey: null,
  revokingId: null,
  revokeError: null,
  testing: false,
  testResult: null,
};

const apiKeysSlice = createSlice({
  name: 'apiKeys',
  initialState,
  reducers: {
    clearGeneratedApiKey(state) {
      state.generatedKey = null;
    },
    clearApiKeyTestResult(state) {
      state.testResult = null;
    },
    clearApiKeyErrors(state) {
      state.keysError = null;
      state.generateError = null;
      state.revokeError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchApiKeys.pending, (state) => {
        state.keysLoading = true;
        state.keysError = null;
      })
      .addCase(fetchApiKeys.fulfilled, (state, action) => {
        state.keysLoading = false;
        state.keys = action.payload;
      })
      .addCase(fetchApiKeys.rejected, (state, action) => {
        state.keysLoading = false;
        state.keysError = action.payload || action.error.message;
      })
      .addCase(generateApiKey.pending, (state) => {
        state.generating = true;
        state.generateError = null;
        state.generatedKey = null;
      })
      .addCase(generateApiKey.fulfilled, (state, action) => {
        state.generating = false;
        state.generatedKey = action.payload;
      })
      .addCase(generateApiKey.rejected, (state, action) => {
        state.generating = false;
        state.generateError = action.payload || action.error.message;
      })
      .addCase(revokeApiKey.pending, (state, action) => {
        state.revokingId = action.meta.arg;
        state.revokeError = null;
      })
      .addCase(revokeApiKey.fulfilled, (state, action) => {
        state.revokingId = null;
        state.keys = state.keys.map((key) =>
          key.id === action.payload ? { ...key, active: false } : key
        );
      })
      .addCase(revokeApiKey.rejected, (state, action) => {
        state.revokingId = null;
        state.revokeError = action.payload?.message || action.payload || action.error.message;
      })
      .addCase(testApiKey.pending, (state) => {
        state.testing = true;
        state.testResult = null;
      })
      .addCase(testApiKey.fulfilled, (state, action) => {
        state.testing = false;
        state.testResult = action.payload;
      })
      .addCase(testApiKey.rejected, (state, action) => {
        state.testing = false;
        state.testResult = action.payload || {
          ok: false,
          status: 'Request error',
          data: { message: action.error.message },
        };
      });
  },
});

export const {
  clearGeneratedApiKey,
  clearApiKeyTestResult,
  clearApiKeyErrors,
} = apiKeysSlice.actions;
export default apiKeysSlice.reducer;
