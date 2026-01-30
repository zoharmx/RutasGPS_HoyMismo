'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  Play, Pause, Upload, MapPin, Clock, Gauge, 
  Car, Activity, TrendingUp, Zap, ArrowRight,
  Navigation, FastForward, Rewind, Target, Route
} from 'lucide-react';
import dynamic from 'next/dynamic';

// Dynamic import of Leaflet to avoid SSR issues
const LeafletMap = dynamic(() => import('@/components/LeafletMap'), { ssr: false });

// Animated Counter Component
function AnimatedCounter({ value, duration = 1000 }: { value: number, duration?: number }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTime: number;
    let animationFrame: number;

    const animate = (currentTime: number) => {
      if (!startTime) startTime = currentTime;
      const progress = Math.min((currentTime - startTime) / duration, 1);
      
      setCount(Math.floor(progress * value));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };

    animationFrame = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(animationFrame);
  }, [value, duration]);

  return <span>{count.toLocaleString()}</span>;
}

// Stat Card with Gradient
function StatCard({ 
  icon: Icon, 
  label, 
  value, 
  suffix = '', 
  gradient, 
  color 
}: { 
  icon: any, 
  label: string, 
  value: number | string, 
  suffix?: string,
  gradient: string,
  color: string
}) {
  return (
    <Card className={`relative overflow-hidden border-0 bg-gradient-to-br ${gradient} text-white shadow-2xl`}>
      <CardContent className="p-6 relative z-10">
        <div className="flex items-start justify-between">
          <div>
            <p className={`text-sm font-medium ${color} mb-2 uppercase tracking-wider`}>
              {label}
            </p>
            <p className={`text-4xl font-bold ${color}`}>
              {typeof value === 'number' ? (
                <>
                  <AnimatedCounter value={value} />
                  {suffix}
                </>
              ) : (
                value
              )}
            </p>
          </div>
          <div className={`p-3 rounded-xl bg-white/20 ${color}`}>
            <Icon className="h-6 w-6" />
          </div>
        </div>
      </CardContent>
      <div className="absolute inset-0 bg-white/5 backdrop-blur-sm" />
    </Card>
  );
}

export default function GPSTrackerPage() {
  const [gpsData, setGpsData] = useState<{
    coords: [number, number][];
    speeds: number[];
    times: string[];
  }>({ coords: [], speeds: [], times: [] });
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [stats, setStats] = useState({
    totalPoints: 0,
    maxSpeed: 0,
    avgSpeed: 0,
    startTime: '-',
    endTime: '-',
    currentSpeed: 0,
    distance: 0,
  });
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [fileName, setFileName] = useState('');
  const [speedHistory, setSpeedHistory] = useState<number[]>([]);
  const playbackTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Handle CSV file upload
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();

    reader.onload = (e) => {
      const text = e.target?.result as string;
      parseCSV(text);
    };

    reader.readAsText(file);
  };

  // Calculate distance between two points (Haversine formula)
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  // Parse CSV data
  const parseCSV = (csvText: string) => {
    const lines = csvText.split('\n').filter((line) => line.trim());
    const headers = lines[0].split(',').map((h) => h.trim());

    const coords: [number, number][] = [];
    const speeds: number[] = [];
    const times: string[] = [];

    let maxSpeed = 0;
    let totalSpeed = 0;
    let startTime: Date | null = null;
    let endTime: Date | null = null;
    let totalDistance = 0;

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map((v) => v.trim());
      const row: Record<string, string> = {};
      headers.forEach((header, idx) => {
        row[header] = values[idx] || '';
      });

      const lat = parseFloat(row['Latitud'] || row['Latitude'] || row['lat'] || '');
      const lon = parseFloat(row['Longitud'] || row['Longitude'] || row['lng'] || '');
      const speed = parseFloat(row['Velocidad'] || row['Speed'] || row['speed'] || '0');
      const time = row['Fecha'] || row['Time'] || row['timestamp'] || '';

      if (!isNaN(lat) && !isNaN(lon) && lat !== 0 && lon !== 0) {
        coords.push([lat, lon]);
        const speedValue = isNaN(speed) ? 0 : speed;
        speeds.push(speedValue);
        times.push(time);

        maxSpeed = Math.max(maxSpeed, speedValue);
        totalSpeed += speedValue;

        if (coords.length > 1) {
          const prevCoord = coords[coords.length - 2];
          totalDistance += calculateDistance(
            prevCoord[0], prevCoord[1],
            lat, lon
          );
        }

        const parsedTime = new Date(time);
        if (!isNaN(parsedTime.getTime())) {
          if (!startTime || parsedTime < startTime) startTime = parsedTime;
          if (!endTime || parsedTime > endTime) endTime = parsedTime;
        }
      }
    }

    if (coords.length > 0) {
      setGpsData({ coords, speeds, times });
      setStats({
        totalPoints: coords.length,
        maxSpeed,
        avgSpeed: totalSpeed / coords.length,
        startTime: startTime?.toLocaleString('es-ES') || '-',
        endTime: endTime?.toLocaleString('es-ES') || '-',
        currentSpeed: 0,
        distance: totalDistance,
      });
      setCurrentIndex(0);
      setIsDataLoaded(true);
      setSpeedHistory([]);
    }
  };

  // Toggle playback
  const togglePlayback = () => {
    if (playbackTimerRef.current) {
      clearInterval(playbackTimerRef.current);
      playbackTimerRef.current = null;
      setIsPlaying(false);
    } else if (gpsData.coords.length > 0 && currentIndex < gpsData.coords.length) {
      setIsPlaying(true);
      playbackTimerRef.current = setInterval(() => {
        setCurrentIndex((prev) => {
          const next = prev + 1;
          if (next >= gpsData.coords.length) {
            clearInterval(playbackTimerRef.current!);
            playbackTimerRef.current = null;
            setIsPlaying(false);
            return prev;
          }
          updateCurrentSpeed(next);
          return next;
        });
      }, 50);
    }
  };

  // Handle slider change
  const handleSliderChange = (value: number[]) => {
    const newIndex = value[0];
    setCurrentIndex(newIndex);
    
    // Update current speed
    if (gpsData.speeds[newIndex] !== undefined) {
      setStats((prev) => ({
        ...prev,
        currentSpeed: gpsData.speeds[newIndex],
      }));
      setSpeedHistory(prev => [...prev.slice(-50), gpsData.speeds[newIndex]]);
    }
    
    if (playbackTimerRef.current) {
      clearInterval(playbackTimerRef.current);
      playbackTimerRef.current = null;
      setIsPlaying(false);
    }
  };

  // Update current speed during playback
  const updateCurrentSpeed = (index: number) => {
    if (gpsData.speeds[index] !== undefined) {
      setStats((prev) => ({
        ...prev,
        currentSpeed: gpsData.speeds[index],
      }));
      setSpeedHistory(prev => [...prev.slice(-50), gpsData.speeds[index]]);
    }
  };

  // Jump forward
  const jumpForward = () => {
    const newIndex = Math.min(currentIndex + 100, gpsData.coords.length - 1);
    setCurrentIndex(newIndex);
    updateCurrentSpeed(newIndex);
  };

  // Jump backward
  const jumpBackward = () => {
    const newIndex = Math.max(currentIndex - 100, 0);
    setCurrentIndex(newIndex);
    updateCurrentSpeed(newIndex);
  };

  // Jump to start
  const jumpToStart = () => {
    setCurrentIndex(0);
    updateCurrentSpeed(0);
    if (playbackTimerRef.current) {
      clearInterval(playbackTimerRef.current);
      playbackTimerRef.current = null;
      setIsPlaying(false);
    }
  };

  // Jump to end
  const jumpToEnd = () => {
    const newIndex = gpsData.coords.length - 1;
    setCurrentIndex(newIndex);
    updateCurrentSpeed(newIndex);
    if (playbackTimerRef.current) {
      clearInterval(playbackTimerRef.current);
      playbackTimerRef.current = null;
      setIsPlaying(false);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (playbackTimerRef.current) {
        clearInterval(playbackTimerRef.current);
      }
    };
  }, []);

  // Reset the tracker
  const handleReset = () => {
    if (playbackTimerRef.current) {
      clearInterval(playbackTimerRef.current);
      playbackTimerRef.current = null;
    }
    setIsPlaying(false);
    setCurrentIndex(0);
    setGpsData({ coords: [], speeds: [], times: [] });
    setIsDataLoaded(false);
    setFileName('');
    setSpeedHistory([]);
    setStats({
      totalPoints: 0,
      maxSpeed: 0,
      avgSpeed: 0,
      startTime: '-',
      endTime: '-',
      currentSpeed: 0,
      distance: 0,
    });
  };

  // Speed Chart Component
  function SpeedChart({ speeds, currentIndex }: { speeds: number[], currentIndex: number }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const requestRef = useRef<number>();

    useEffect(() => {
      if (!canvasRef.current) return;

      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const drawChart = () => {
        const width = canvas.width = canvas.offsetWidth;
        const height = canvas.height = canvas.offsetHeight;

        // Clear canvas
        ctx.clearRect(0, 0, width, height);

        const displaySpeeds = speeds.slice(-100);
        const maxVal = Math.max(...displaySpeeds, 100);
        const padding = 20;

        // Draw gradient area
        const gradient = ctx.createLinearGradient(0, 0, 0, height);
        gradient.addColorStop(0, 'rgba(59, 130, 246, 0.3)');
        gradient.addColorStop(1, 'rgba(59, 130, 246, 0)');

        ctx.beginPath();
        ctx.moveTo(padding, height - padding);

        displaySpeeds.forEach((speed, i) => {
          const x = padding + (i / (displaySpeeds.length - 1)) * (width - 2 * padding);
          const y = height - padding - (speed / maxVal) * (height - 2 * padding);
          ctx.lineTo(x, y);
        });

        ctx.lineTo(width - padding, height - padding);
        ctx.closePath();
        ctx.fillStyle = gradient;
        ctx.fill();

        // Draw line
        ctx.beginPath();
        displaySpeeds.forEach((speed, i) => {
          const x = padding + (i / (displaySpeeds.length - 1)) * (width - 2 * padding);
          const y = height - padding - (speed / maxVal) * (height - 2 * padding);
          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        });
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Draw current point
        const lastSpeed = displaySpeeds[displaySpeeds.length - 1];
        const lastX = width - padding;
        const lastY = height - padding - (lastSpeed / maxVal) * (height - 2 * padding);

        ctx.beginPath();
        ctx.arc(lastX, lastY, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#3b82f6';
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();

        requestRef.current = requestAnimationFrame(drawChart);
      };

      drawChart();

      return () => {
        if (requestRef.current) {
          cancelAnimationFrame(requestRef.current);
        }
      };
    }, [speeds]);

    return (
      <div className="w-full h-32 bg-gradient-to-br from-slate-900 to-slate-800 rounded-xl p-4">
        <canvas ref={canvasRef} className="w-full h-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse delay-1000" />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Header */}
        <header className="border-b border-slate-800/50 backdrop-blur-xl bg-slate-950/50 sticky top-0 z-50">
          <div className="container mx-auto px-6 py-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl blur-lg opacity-50 animate-pulse" />
                  <div className="relative p-3 bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl shadow-2xl">
                    <Navigation className="h-6 w-6 text-white" />
                  </div>
                </div>
                <div>
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                    GPS Tracker Pro
                  </h1>
                  <p className="text-sm text-slate-400 flex items-center gap-2">
                    <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                    Sistema de Monitoreo en Tiempo Real
                  </p>
                </div>
              </div>
              
              <Badge className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white border-0 shadow-lg">
                <Activity className="h-4 w-4 mr-2" />
                LIVE DEMO
              </Badge>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 container mx-auto px-6 py-8">
          <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
            {/* Left Panel - Stats & Controls */}
            <div className="xl:col-span-1 space-y-6">
              {/* File Upload */}
              <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-800/50 shadow-2xl">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg">
                      <Upload className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white">Cargar Datos GPS</h3>
                      <p className="text-xs text-slate-400">Selecciona archivo CSV</p>
                    </div>
                  </div>
                  
                  <Input
                    type="file"
                    accept=".csv"
                    onChange={handleFileUpload}
                    className="cursor-pointer bg-slate-800/50 border-slate-700 text-white file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-gradient-to-r file:from-blue-600 file:to-purple-600 file:text-white hover:file:opacity-90"
                  />
                  
                  {fileName && (
                    <div className="mt-4 p-3 bg-slate-800/50 rounded-lg border border-slate-700/50">
                      <p className="text-sm text-slate-300 flex items-center gap-2">
                        <Route className="h-4 w-4 text-blue-400" />
                        {fileName}
                      </p>
                    </div>
                  )}
                  
                  {isDataLoaded && (
                    <Button
                      variant="outline"
                      onClick={handleReset}
                      className="w-full mt-4 bg-slate-800/50 border-slate-700 text-white hover:bg-slate-700/50"
                    >
                      <Upload className="mr-2 h-4 w-4" />
                      Cargar Nuevo Archivo
                    </Button>
                  )}
                </CardContent>
              </Card>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-4">
                <StatCard
                  icon={Activity}
                  label="Puntos GPS"
                  value={stats.totalPoints}
                  gradient="from-blue-600 to-blue-700"
                  color="text-blue-100"
                />
                <StatCard
                  icon={Zap}
                  label="Vel. Máxima"
                  value={stats.maxSpeed}
                  suffix=" km/h"
                  gradient="from-purple-600 to-purple-700"
                  color="text-purple-100"
                />
                <StatCard
                  icon={Gauge}
                  label="Vel. Promedio"
                  value={stats.avgSpeed}
                  suffix=" km/h"
                  gradient="from-pink-600 to-pink-700"
                  color="text-pink-100"
                />
                <StatCard
                  icon={Route}
                  label="Distancia"
                  value={stats.distance.toFixed(2)}
                  suffix=" km"
                  gradient="from-indigo-600 to-indigo-700"
                  color="text-indigo-100"
                />
              </div>

              {/* Current Status */}
              <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-800/50 shadow-2xl">
                <CardContent className="p-6 space-y-4">
                  <h3 className="font-semibold text-white flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                    Estado Actual
                  </h3>
                  
                  {/* Speed Display */}
                  <div className="relative p-6 bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-2xl border border-slate-700/50 overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-full blur-2xl" />
                    <div className="relative z-10">
                      <p className="text-sm text-slate-400 mb-2 flex items-center gap-2">
                        <Gauge className="h-4 w-4" />
                        Velocidad Actual
                      </p>
                      <p className="text-5xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                        {stats.currentSpeed.toFixed(1)}
                        <span className="text-2xl text-slate-400 ml-2">km/h</span>
                      </p>
                    </div>
                  </div>

                  {/* Time Display */}
                  <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-xl border border-slate-700/50">
                    <div className="flex items-center gap-3">
                      <Clock className="h-5 w-5 text-blue-400" />
                      <div>
                        <p className="text-xs text-slate-400">Hora Actual</p>
                        <p className="text-sm font-semibold text-white">
                          {isDataLoaded && gpsData.times[currentIndex]
                            ? new Date(gpsData.times[currentIndex]).toLocaleTimeString('es-ES')
                            : '--:--:--'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-400">Progreso</p>
                      <p className="text-sm font-bold text-blue-400">
                        {currentIndex + 1} / {gpsData.coords.length}
                      </p>
                    </div>
                  </div>

                  {/* Location Display */}
                  <div className="flex items-center gap-3 p-4 bg-slate-800/50 rounded-xl border border-slate-700/50">
                    <div className="p-2 bg-gradient-to-br from-green-600 to-emerald-600 rounded-lg">
                      <MapPin className="h-5 w-5 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-slate-400">Posición Actual</p>
                      <p className="text-sm font-semibold text-white">
                        {isDataLoaded && gpsData.coords[currentIndex]
                          ? `${gpsData.coords[currentIndex][0].toFixed(6)}, ${gpsData.coords[currentIndex][1].toFixed(6)}`
                          : '---.------, ---.------'}
                      </p>
                    </div>
                  </div>

                  {/* Speed Chart */}
                  {isDataLoaded && (
                    <div>
                      <p className="text-xs text-slate-400 mb-2 flex items-center gap-2">
                        <TrendingUp className="h-3 w-3" />
                        Historial de Velocidad
                      </p>
                      <SpeedChart speeds={speedHistory.length > 0 ? speedHistory : [stats.currentSpeed]} currentIndex={currentIndex} />
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Playback Controls */}
              <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-800/50 shadow-2xl">
                <CardContent className="p-6 space-y-6">
                  <h3 className="font-semibold text-white flex items-center gap-2">
                    <Car className="h-5 w-5 text-blue-400" />
                    Controles de Reproducción
                  </h3>
                  
                  {/* Main Controls */}
                  <div className="flex items-center justify-center gap-2">
                    <Button
                      onClick={jumpToStart}
                      disabled={!isDataLoaded}
                      variant="outline"
                      size="icon"
                      className="bg-slate-800/50 border-slate-700 text-white hover:bg-slate-700/50"
                    >
                      <Rewind className="h-4 w-4" />
                    </Button>
                    
                    <Button
                      onClick={jumpBackward}
                      disabled={!isDataLoaded}
                      variant="outline"
                      size="icon"
                      className="bg-slate-800/50 border-slate-700 text-white hover:bg-slate-700/50"
                    >
                      <Rewind className="h-4 w-4 rotate-180" />
                    </Button>
                    
                    <Button
                      onClick={togglePlayback}
                      disabled={!isDataLoaded || gpsData.coords.length === 0}
                      size="lg"
                      className="w-20 h-20 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-full shadow-2xl border-4 border-slate-800"
                    >
                      {isPlaying ? (
                        <Pause className="h-8 w-8" />
                      ) : (
                        <Play className="h-8 w-8 ml-1" />
                      )}
                    </Button>
                    
                    <Button
                      onClick={jumpForward}
                      disabled={!isDataLoaded}
                      variant="outline"
                      size="icon"
                      className="bg-slate-800/50 border-slate-700 text-white hover:bg-slate-700/50"
                    >
                      <FastForward className="h-4 w-4" />
                    </Button>
                    
                    <Button
                      onClick={jumpToEnd}
                      disabled={!isDataLoaded}
                      variant="outline"
                      size="icon"
                      className="bg-slate-800/50 border-slate-700 text-white hover:bg-slate-700/50"
                    >
                      <FastForward className="h-4 w-4 -scale-x-100" />
                    </Button>
                  </div>

                  {/* Timeline Slider */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-400 flex items-center gap-2">
                        <Target className="h-4 w-4" />
                        Línea de Tiempo
                      </span>
                      <Badge className="bg-gradient-to-r from-blue-600 to-purple-600 text-white border-0">
                        {((currentIndex / (gpsData.coords.length - 1)) * 100).toFixed(1)}%
                      </Badge>
                    </div>
                    
                    <div className="relative">
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-full blur-lg" />
                      <Slider
                        value={[currentIndex]}
                        onValueChange={handleSliderChange}
                        max={gpsData.coords.length - 1}
                        step={1}
                        disabled={!isDataLoaded}
                        className="relative z-10"
                      />
                    </div>

                    <div className="flex justify-between text-xs text-slate-400">
                      <span>Inicio</span>
                      <span>{stats.startTime !== '-' ? new Date(stats.startTime).toLocaleTimeString('es-ES') : '--:--'}</span>
                      <span>Fin</span>
                      <span>{stats.endTime !== '-' ? new Date(stats.endTime).toLocaleTimeString('es-ES') : '--:--'}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Panel - Map */}
            <div className="xl:col-span-3">
              <Card className="bg-slate-900/50 backdrop-blur-xl border-slate-800/50 shadow-2xl h-full">
                <CardContent className="p-6 h-full">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h3 className="text-xl font-bold text-white flex items-center gap-3">
                        <div className="p-2 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg">
                          <MapPin className="h-5 w-5 text-white" />
                        </div>
                        Mapa de Recorrido
                      </h3>
                      <p className="text-sm text-slate-400 mt-1">
                        {isDataLoaded
                          ? 'Visualización en tiempo real del recorrido GPS'
                          : 'Carga un archivo CSV para visualizar la ruta'}
                      </p>
                    </div>
                    
                    {isDataLoaded && (
                      <Badge className="px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white border-0 shadow-lg animate-pulse">
                        <span className="w-2 h-2 bg-white rounded-full mr-2" />
                        ACTIVO
                      </Badge>
                    )}
                  </div>
                  
                  <div className="relative w-full h-[calc(100vh-300px)] min-h-[600px] rounded-2xl overflow-hidden border-2 border-slate-700/50 shadow-2xl">
                    {isDataLoaded ? (
                      <div className="relative w-full h-full">
                        <div className="absolute inset-0 bg-gradient-to-br from-slate-800 to-slate-900" />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="text-center space-y-4">
                            <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
                            <p className="text-slate-400">Cargando mapa...</p>
                          </div>
                        </div>
                        <div className="absolute inset-0">
                          <LeafletMap
                            coords={gpsData.coords}
                            currentIndex={currentIndex}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900">
                        <div className="text-center space-y-6">
                          <div className="relative mx-auto w-32 h-32">
                            <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 rounded-3xl blur-2xl opacity-30 animate-pulse" />
                            <div className="relative w-full h-full bg-gradient-to-br from-slate-800 to-slate-900 rounded-3xl border-2 border-slate-700/50 flex items-center justify-center">
                              <MapPin className="h-16 w-16 text-slate-600" />
                            </div>
                          </div>
                          <div>
                            <p className="text-2xl font-bold text-white mb-2">
                              Esperando Datos GPS
                            </p>
                            <p className="text-slate-400 flex items-center gap-2">
                              <Upload className="h-4 w-4" />
                              Sube un archivo CSV para comenzar
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-800/50 backdrop-blur-xl bg-slate-950/50 mt-auto">
          <div className="container mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400 flex items-center gap-2">
                <Navigation className="h-4 w-4" />
                GPS Tracker Pro Demo
              </p>
              <div className="flex items-center gap-4">
                <Badge className="bg-gradient-to-r from-blue-600 to-purple-600 text-white border-0">
                  Powered by Next.js
                </Badge>
                <Badge className="bg-gradient-to-r from-purple-600 to-pink-600 text-white border-0">
                  Leaflet Maps
                </Badge>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
