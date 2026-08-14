import { useState, useEffect, useRef, useCallback } from 'react';
import { GpsTelemetry, GpsStatus } from '../types/gis';
import { calculateDistance } from '../utils/geoCalculations';

interface UseGpsTrackerOptions {
  accuracyThresholdMeters?: number;
  minDistanceStepMeters?: number;
  initialLat?: number;
  initialLng?: number;
}

export function useGpsTracker(options: UseGpsTrackerOptions = {}) {
  const {
    accuracyThresholdMeters = 20,
    minDistanceStepMeters = 2.5,
    initialLat = 29.5892,
    initialLng = 79.6467,
  } = options;

  const [position, setPosition] = useState<GpsTelemetry>({
    latitude: initialLat,
    longitude: initialLng,
    accuracy: 4.2,
    altitude: 1640,
    altitudeAccuracy: 3.0,
    heading: 42,
    speed: 0.0,
    timestamp: Date.now(),
  });

  const [status, setStatus] = useState<GpsStatus>('searching');
  const [isRecordingTrack, setIsRecordingTrack] = useState<boolean>(false);
  const [recordedTrack, setRecordedTrack] = useState<number[][]>([]); // [[lng, lat], ...]
  const [trackDistanceMeters, setTrackDistanceMeters] = useState<number>(0);
  const [trackStartTime, setTrackStartTime] = useState<number | null>(null);

  const watchIdRef = useRef<number | null>(null);
  const lastRecordedPointRef = useRef<[number, number] | null>(null);

  // Success handler for native geolocation
  const handleGeoSuccess = useCallback(
    (pos: GeolocationPosition) => {
      const coords = pos.coords;
      const telemetry: GpsTelemetry = {
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracy: coords.accuracy,
        altitude: coords.altitude,
        altitudeAccuracy: coords.altitudeAccuracy,
        heading: coords.heading,
        speed: coords.speed ? coords.speed * 3.6 : null, // Convert m/s to km/h
        timestamp: pos.timestamp || Date.now(),
      };

      setPosition(telemetry);

      if (coords.accuracy > accuracyThresholdMeters) {
        setStatus('poor_accuracy');
      } else {
        setStatus('active');
      }

      // If actively recording a line or polygon track
      if (isRecordingTrack) {
        const currentCoord: [number, number] = [coords.longitude, coords.latitude];
        if (!lastRecordedPointRef.current) {
          lastRecordedPointRef.current = currentCoord;
          setRecordedTrack([currentCoord]);
        } else {
          const dist = calculateDistance(lastRecordedPointRef.current, currentCoord);
          if (dist >= minDistanceStepMeters) {
            setRecordedTrack((prev) => [...prev, currentCoord]);
            setTrackDistanceMeters((prev) => prev + dist);
            lastRecordedPointRef.current = currentCoord;
          }
        }
      }
    },
    [accuracyThresholdMeters, minDistanceStepMeters, isRecordingTrack]
  );

  // Error handler for native geolocation
  const handleGeoError = useCallback((err: GeolocationPositionError) => {
    if (err.code === err.PERMISSION_DENIED) {
      setStatus('permission_denied');
    } else if (err.code === err.POSITION_UNAVAILABLE) {
      setStatus('unavailable');
    } else {
      setStatus('poor_accuracy');
    }
  }, []);

  // Start watching native GPS
  const startGpsWatch = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setStatus('unavailable');
      return;
    }

    setStatus('searching');

    navigator.geolocation.getCurrentPosition(handleGeoSuccess, handleGeoError, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 1000,
    });

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      handleGeoSuccess,
      handleGeoError,
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 1000,
      }
    );
  }, [handleGeoSuccess, handleGeoError]);

  // Request immediate real GPS fix and set position
  const locateCurrentPosition = useCallback((): Promise<[number, number] | null> => {
    return new Promise((resolve) => {
      if (!('geolocation' in navigator)) {
        setStatus('unavailable');
        resolve(null);
        return;
      }

      setStatus('searching');

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = pos.coords;
          const telemetry: GpsTelemetry = {
            latitude: coords.latitude,
            longitude: coords.longitude,
            accuracy: coords.accuracy,
            altitude: coords.altitude,
            altitudeAccuracy: coords.altitudeAccuracy,
            heading: coords.heading,
            speed: coords.speed ? coords.speed * 3.6 : 0,
            timestamp: pos.timestamp || Date.now(),
          };

          setPosition(telemetry);
          setStatus(coords.accuracy > accuracyThresholdMeters ? 'poor_accuracy' : 'active');

          if (isRecordingTrack) {
            const currentCoord: [number, number] = [coords.longitude, coords.latitude];
            if (!lastRecordedPointRef.current) {
              lastRecordedPointRef.current = currentCoord;
              setRecordedTrack([currentCoord]);
            } else {
              const dist = calculateDistance(lastRecordedPointRef.current, currentCoord);
              if (dist >= minDistanceStepMeters) {
                setRecordedTrack((prev) => [...prev, currentCoord]);
                setTrackDistanceMeters((prev) => prev + dist);
                lastRecordedPointRef.current = currentCoord;
              }
            }
          }

          // Restart watching from this new fresh position
          if (watchIdRef.current !== null) {
            navigator.geolocation.clearWatch(watchIdRef.current);
          }
          watchIdRef.current = navigator.geolocation.watchPosition(
            handleGeoSuccess,
            handleGeoError,
            {
              enableHighAccuracy: true,
              timeout: 15000,
              maximumAge: 1000,
            }
          );

          resolve([coords.longitude, coords.latitude]);
        },
        (err) => {
          handleGeoError(err);
          resolve(null);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );
    });
  }, [accuracyThresholdMeters, minDistanceStepMeters, isRecordingTrack, handleGeoSuccess, handleGeoError]);

  // Request / Refresh GPS Lock
  const refreshGps = useCallback(() => {
    startGpsWatch();
  }, [startGpsWatch]);

  // Track recording controls
  const startTrackRecording = useCallback(() => {
    setRecordedTrack([[position.longitude, position.latitude]]);
    lastRecordedPointRef.current = [position.longitude, position.latitude];
    setTrackDistanceMeters(0);
    setTrackStartTime(Date.now());
    setIsRecordingTrack(true);
  }, [position]);

  const stopTrackRecording = useCallback(() => {
    setIsRecordingTrack(false);
    return recordedTrack;
  }, [recordedTrack]);

  const clearTrack = useCallback(() => {
    setIsRecordingTrack(false);
    setRecordedTrack([]);
    setTrackDistanceMeters(0);
    setTrackStartTime(null);
    lastRecordedPointRef.current = null;
  }, []);

  useEffect(() => {
    startGpsWatch();
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [startGpsWatch]);

  return {
    position,
    status,
    refreshGps,
    locateCurrentPosition,
    // Track recording
    isRecordingTrack,
    recordedTrack,
    trackDistanceMeters,
    trackStartTime,
    startTrackRecording,
    stopTrackRecording,
    clearTrack,
  };
}
