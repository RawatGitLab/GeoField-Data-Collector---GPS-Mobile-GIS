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
  const [isSimulated, setIsSimulated] = useState<boolean>(false);
  const [isRecordingTrack, setIsRecordingTrack] = useState<boolean>(false);
  const [recordedTrack, setRecordedTrack] = useState<number[][]>([]); // [[lng, lat], ...]
  const [trackDistanceMeters, setTrackDistanceMeters] = useState<number>(0);
  const [trackStartTime, setTrackStartTime] = useState<number | null>(null);

  const watchIdRef = useRef<number | null>(null);
  const lastRecordedPointRef = useRef<[number, number] | null>(null);
  const simulationIntervalRef = useRef<any>(null);

  // Success handler for native geolocation
  const handleGeoSuccess = useCallback(
    (pos: GeolocationPosition) => {
      if (isSimulated) return;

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
    [accuracyThresholdMeters, minDistanceStepMeters, isRecordingTrack, isSimulated]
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
    if (isSimulated) return;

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
  }, [handleGeoSuccess, handleGeoError, isSimulated]);

  // Request immediate real GPS fix and set position
  const locateCurrentPosition = useCallback((): Promise<[number, number] | null> => {
    return new Promise((resolve) => {
      if (!('geolocation' in navigator)) {
        setStatus('unavailable');
        resolve(null);
        return;
      }

      setStatus('searching');
      // If simulated mode was on, disable simulation so live GPS takes over
      if (isSimulated) {
        setIsSimulated(false);
        if (simulationIntervalRef.current) {
          clearInterval(simulationIntervalRef.current);
          simulationIntervalRef.current = null;
        }
      }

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
  }, [accuracyThresholdMeters, minDistanceStepMeters, isRecordingTrack, isSimulated, handleGeoSuccess, handleGeoError]);

  // Request / Refresh GPS Lock
  const refreshGps = useCallback(() => {
    if (isSimulated) return;
    startGpsWatch();
  }, [isSimulated, startGpsWatch]);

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

  // Simulator controls for field testing indoors / desktop
  const toggleSimulation = useCallback((enable?: boolean) => {
    setIsSimulated((prev) => {
      const next = enable !== undefined ? enable : !prev;
      if (next) {
        setStatus('simulated');
        if (watchIdRef.current !== null) {
          navigator.geolocation.clearWatch(watchIdRef.current);
          watchIdRef.current = null;
        }
      } else {
        if (simulationIntervalRef.current) {
          clearInterval(simulationIntervalRef.current);
          simulationIntervalRef.current = null;
        }
        startGpsWatch();
      }
      return next;
    });
  }, [startGpsWatch]);

  // Step simulation walking
  const simulateWalkStep = useCallback(
    (deltaBearingDeg: number = 0, stepMeters: number = 4) => {
      setPosition((prev) => {
        const heading = (prev.heading || 0 + deltaBearingDeg) % 360;
        const rad = (heading * Math.PI) / 180;
        // ~111,111 meters per degree latitude
        const deltaLat = (Math.cos(rad) * stepMeters) / 111111;
        // Adjust longitude by cos(latitude)
        const deltaLng =
          (Math.sin(rad) * stepMeters) /
          (111111 * Math.cos((prev.latitude * Math.PI) / 180));

        const nextLat = prev.latitude + deltaLat;
        const nextLng = prev.longitude + deltaLng;
        const accuracy = Math.max(1.8, Math.min(6.5, prev.accuracy + (Math.random() - 0.5) * 0.4));
        const altitude = (prev.altitude || 1640) + (Math.random() - 0.48) * 0.8;

        const nextTele: GpsTelemetry = {
          latitude: Number(nextLat.toFixed(7)),
          longitude: Number(nextLng.toFixed(7)),
          accuracy: Number(accuracy.toFixed(1)),
          altitude: Number(altitude.toFixed(1)),
          altitudeAccuracy: 2.0,
          heading: Math.round(heading),
          speed: 4.8, // 4.8 km/h walking
          timestamp: Date.now(),
        };

        if (isRecordingTrack) {
          const newCoord: [number, number] = [nextTele.longitude, nextTele.latitude];
          if (lastRecordedPointRef.current) {
            const dist = calculateDistance(lastRecordedPointRef.current, newCoord);
            setTrackDistanceMeters((d) => d + dist);
          }
          lastRecordedPointRef.current = newCoord;
          setRecordedTrack((pts) => [...pts, newCoord]);
        }

        return nextTele;
      });
    },
    [isRecordingTrack]
  );

  // Set position directly (e.g. clicking simulator waypoint)
  const setManualPosition = useCallback(
    (lat: number, lng: number) => {
      const nextTele: GpsTelemetry = {
        latitude: lat,
        longitude: lng,
        accuracy: 2.4,
        altitude: 1650,
        altitudeAccuracy: 2.0,
        heading: 90,
        speed: 0,
        timestamp: Date.now(),
      };
      setPosition(nextTele);
      if (isRecordingTrack) {
        const newCoord: [number, number] = [lng, lat];
        setRecordedTrack((pts) => [...pts, newCoord]);
        if (lastRecordedPointRef.current) {
          const dist = calculateDistance(lastRecordedPointRef.current, newCoord);
          setTrackDistanceMeters((d) => d + dist);
        }
        lastRecordedPointRef.current = newCoord;
      }
    },
    [isRecordingTrack]
  );

  useEffect(() => {
    startGpsWatch();
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      if (simulationIntervalRef.current) {
        clearInterval(simulationIntervalRef.current);
      }
    };
  }, [startGpsWatch]);

  return {
    position,
    status,
    refreshGps,
    locateCurrentPosition,
    isSimulated,
    toggleSimulation,
    simulateWalkStep,
    setManualPosition,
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
