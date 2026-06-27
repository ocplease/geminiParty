import { useEffect, useState } from 'react';
import { ensureModelsLoaded } from './faceApi';

export type FaceApiReadyState = {
  loaded: boolean;
  error: string | null;
};

export function useFaceApiReady(): FaceApiReadyState {
  const [state, setState] = useState<FaceApiReadyState>({ loaded: false, error: null });
  useEffect(() => {
    let cancelled = false;
    ensureModelsLoaded()
      .then(() => {
        if (!cancelled) setState({ loaded: true, error: null });
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setState({
            loaded: false,
            error: err instanceof Error ? err.message : 'Failed to load face recognition models',
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return state;
}
