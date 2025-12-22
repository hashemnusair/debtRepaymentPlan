import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Calendar, Clock, CheckCircle, ArrowDown, Heart } from 'lucide-react';

interface PaymentEvent {
  id: string;
  date: Date;
  description: string;
  amount: number;
  type: 'payment' | 'loan' | 'completed';
  details?: string[];
  countsTowardTotals?: boolean;
  isPaid?: boolean;
}

function App() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const currentTimeRef = useRef(currentTime);
  const timelineContainerRef = useRef<HTMLDivElement | null>(null);
  const dotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [todayPosition, setTodayPosition] = useState<number | null>(null);
  
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    
    return () => clearInterval(timer);
  }, []);

  const events: PaymentEvent[] = useMemo(() => [
    {
      id: 'today',
      date: new Date('2025-09-12'),
      description: 'Initial Settlements',
      amount: 250,
      type: 'completed',
      isPaid: true,
      countsTowardTotals: false,
      details: [
        'Pay Noor: 300 JODs',
        'Pay Dina: 2,000 JODs',
        'Dina pays Mom: 600 JODs',
        'Settle original debt: 250 JODs (6,250 → 6,000)',
        'Receive from Mom: 5,000 JODs'
      ]
    },
    {
      id: 'oct',
      date: new Date('2025-10-12'),
      description: 'Monthly Payment',
      amount: 1750,
      type: 'payment',
      isPaid: true
    },
    {
      id: 'nov',
      date: new Date('2025-11-12'),
      description: 'Monthly Payment',
      amount: 1750,
      type: 'payment',
      isPaid: false
    },
    {
      id: 'dec',
      date: new Date('2025-12-12'),
      description: 'Monthly Payment',
      amount: 1750,
      type: 'payment',
      isPaid: false
    },
    {
      id: 'jan',
      date: new Date('2026-01-12'),
      description: 'Monthly Payment',
      amount: 1750,
      type: 'payment',
      isPaid: false
    },
    {
      id: 'feb',
      date: new Date('2026-02-12'),
      description: 'Monthly Payment',
      amount: 1000,
      type: 'payment',
      isPaid: false
    },
    {
      id: 'mar',
      date: new Date('2026-03-12'),
      description: 'Monthly Payment',
      amount: 1000,
      type: 'payment',
      isPaid: false
    },
    {
      id: 'apr',
      date: new Date('2026-04-12'),
      description: 'Monthly Payment',
      amount: 1000,
      type: 'payment',
      isPaid: false
    },
    {
      id: 'may',
      date: new Date('2026-05-12'),
      description: 'Final Payment',
      amount: 1000,
      type: 'payment',
      isPaid: false
    }
  ], []);

  const totalDebt = 11000;
  const paidAmount = events.reduce((sum, event) => {
    if (
      (event.type === 'payment' || event.type === 'completed') &&
      event.isPaid &&
      event.countsTowardTotals !== false
    ) {
      return sum + event.amount;
    }
    return sum;
  }, 0);
  const remainingAmount = Math.max(totalDebt - paidAmount, 0);
  const progressPercentage = totalDebt > 0 ? Math.min(100, (paidAmount / totalDebt) * 100) : 0;

  const nextPayment = useMemo(() => {
    return events.find(event => event.date > currentTime && event.type === 'payment');
  }, [currentTime, events]);

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'Asia/Amman'
    });
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZone: 'Asia/Amman'
    });
  };

  const getTimeUntilNext = () => {
    if (!nextPayment) return null;

    const now = currentTime;
    const timeDiff = nextPayment.date.getTime() - now.getTime();
    
    if (timeDiff <= 0) return null;
    
    const days = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((timeDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));
    
    return { days, hours, minutes };
  };

  const timeUntilNext = getTimeUntilNext();

  useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);

  const updateTodayMarkerPosition = useCallback(() => {
    const container = timelineContainerRef.current;
    if (!container) return;

    const containerRect = container.getBoundingClientRect();
    const positions = dotRefs.current.map(dot => {
      if (!dot) return null;
      const rect = dot.getBoundingClientRect();
      return rect.top - containerRect.top + rect.height / 2;
    });

    if (!positions.length) return;

    const now = currentTimeRef.current;
    let previousIndex = -1;
    let nextIndex = -1;

    events.forEach((event, index) => {
      if (event.date <= now) {
        previousIndex = index;
      }
      if (event.date > now && nextIndex === -1) {
        nextIndex = index;
      }
    });

    if (previousIndex === -1) previousIndex = 0;
    if (nextIndex === -1) nextIndex = events.length - 1;

    const fallbackPosition = positions.find(pos => pos !== null) ?? 0;
    const previousPosition = positions[previousIndex] ?? fallbackPosition;
    const nextPosition = positions[nextIndex] ?? previousPosition;

    let computedTop = previousPosition;

    if (previousIndex !== nextIndex) {
      const previousTime = events[previousIndex].date.getTime();
      const nextTime = events[nextIndex].date.getTime();
      const elapsed = now.getTime() - previousTime;
      const totalInterval = nextTime - previousTime;
      const ratio = totalInterval > 0 ? Math.min(Math.max(elapsed / totalInterval, 0), 1) : 0;
      computedTop = previousPosition + (nextPosition - previousPosition) * ratio;
    }

    const containerHeight = containerRect.height;
    const clampedTop = Math.min(Math.max(computedTop, 0), containerHeight);

    setTodayPosition(clampedTop);
  }, [events]);

  useEffect(() => {
    updateTodayMarkerPosition();
  }, [updateTodayMarkerPosition, currentTime]);

  useEffect(() => {
    const handleResize = () => updateTodayMarkerPosition();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [updateTodayMarkerPosition]);

  const isEventPassed = (eventDate: Date) => {
    return eventDate <= currentTime;
  };

  const isEventToday = (eventDate: Date) => {
    const today = currentTime;
    return eventDate.toDateString() === today.toDateString();
  };

  // iCalendar (.ics) helpers and handlers
  const toICSDate = (date: Date): string => {
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    return `${year}${month}${day}`;
  };

  const toICSDateTimeUTC = (date: Date): string => {
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    const d = String(date.getUTCDate()).padStart(2, '0');
    const hh = String(date.getUTCHours()).padStart(2, '0');
    const mm = String(date.getUTCMinutes()).padStart(2, '0');
    const ss = String(date.getUTCSeconds()).padStart(2, '0');
    return `${y}${m}${d}T${hh}${mm}${ss}Z`;
  };

  const addDaysUTC = (date: Date, days: number): Date => {
    const result = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
    result.setUTCDate(result.getUTCDate() + days);
    return result;
  };

  const escapeICS = (text: string): string => {
    return text
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\n/g, '\\n');
  };

  const buildVEVENT = (evt: PaymentEvent): string => {
    const startDate = toICSDate(evt.date);
    const endDate = toICSDate(addDaysUTC(evt.date, 1));
    const nowStamp = toICSDateTimeUTC(new Date());
    const summary = `${evt.description} — ${evt.amount.toLocaleString()} JOD`;
    const description = evt.details ? evt.details.join('\n') : '';
    const uid = `payment-plan-${evt.id}@local`;

    return [
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${startDate}`,
      `DTEND;VALUE=DATE:${endDate}`,
      `SUMMARY:${escapeICS(summary)}`,
      description ? `DESCRIPTION:${escapeICS(description)}` : undefined,
      'STATUS:CONFIRMED',
      'TRANSP:OPAQUE',
      'END:VEVENT'
    ].filter(Boolean).join('\n');
  };

  const generateICSCalendar = (eventsToInclude: PaymentEvent[]): string => {
    const lines: string[] = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Payment Plan Timeline//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH'
    ];
    for (const e of eventsToInclude) {
      lines.push(buildVEVENT(e));
    }
    lines.push('END:VCALENDAR');
    return lines.join('\n');
  };

  const triggerICSDownload = (icsContent: string, filename: string) => {
    const dataUrl = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(icsContent);
    const anchor = document.createElement('a');
    anchor.href = dataUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  const handleAddEventToCalendar = (evt: PaymentEvent) => {
    const ics = generateICSCalendar([evt]);
    triggerICSDownload(ics, `payment-${evt.id}.ics`);
  };

  const handleAddAllEventsToCalendar = () => {
    const ics = generateICSCalendar(events);
    triggerICSDownload(ics, 'payment-plan-all-events.ics');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-md lg:max-w-2xl xl:max-w-4xl mx-auto px-6 py-6">
          <div className="text-center">
            <div className="flex items-center justify-center mb-2">
              <Heart className="w-6 h-6 text-red-500 mr-2" />
              <h1 className="text-2xl font-bold text-gray-900">Payment Plan</h1>
            </div>
            <div className="text-sm text-gray-600 mb-2">
              <Calendar className="w-4 h-4 inline mr-1" />
              {formatDate(currentTime)}
            </div>
            <div className="text-xs text-gray-500 font-mono">
              <Clock className="w-3 h-3 inline mr-1" />
              {formatTime(currentTime)} (Amman)
            </div>
            <div className="mt-4">
              <button
                onClick={handleAddAllEventsToCalendar}
                className="inline-flex items-center px-4 py-2 rounded-full bg-blue-600 text-white hover:bg-blue-700 transition-colors text-sm shadow"
              >
                <Calendar className="w-4 h-4 mr-2" />
                Add All Events to Calendar
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Progress Overview */}
      <div className="max-w-md lg:max-w-2xl xl:max-w-4xl mx-auto px-6 py-6">
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 mb-6">
          <div className="text-center mb-6">
            <div className="text-3xl font-bold text-gray-900 mb-1">
              {progressPercentage.toFixed(1)}%
            </div>
            <div className="text-sm text-gray-600">Complete</div>
          </div>

          <div className="w-full bg-gray-200 rounded-full h-3 mb-4">
            <div
              className="bg-gradient-to-r from-green-500 to-blue-500 h-3 rounded-full transition-all duration-1000 ease-out"
              style={{ width: `${progressPercentage}%` }}
            ></div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-center">
            <div>
              <div className="text-lg font-semibold text-gray-600">{paidAmount.toLocaleString()} JOD</div>
              <div className="text-xs text-gray-500">Paid</div>
            </div>
            <div>
              <div className="text-lg font-semibold text-orange-600">{remainingAmount.toLocaleString()} JOD</div>
              <div className="text-xs text-gray-500">Remaining</div>
            </div>
          </div>
        </div>

        {/* Countdown to Next Payment */}
        {nextPayment && timeUntilNext && (
          <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-3xl shadow-lg p-6 lg:p-8 mb-6 text-white">
            <div className="text-center">
              <div className="text-sm opacity-90 mb-2">Next Payment</div>
              <div className="text-xl font-bold mb-4">{nextPayment.amount.toLocaleString()} JOD</div>
              <div className="text-sm opacity-75 mb-3">{formatDate(nextPayment.date)}</div>
              
              <div className="flex justify-center space-x-4">
                <div className="text-center">
                  <div className="text-2xl font-bold">{timeUntilNext.days}</div>
                  <div className="text-xs opacity-75">Days</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold">{timeUntilNext.hours}</div>
                  <div className="text-xs opacity-75">Hours</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold">{timeUntilNext.minutes}</div>
                  <div className="text-xs opacity-75">Min</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Timeline */}
      <div className="max-w-md lg:max-w-2xl xl:max-w-4xl mx-auto px-6 pb-12">
        <div className="relative" ref={timelineContainerRef}>
          {/* Timeline Line */}
          <div className="absolute left-6 lg:left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-green-500 via-blue-500 to-gray-300"></div>

          {/* Current Date Indicator */}
          <div
            className="absolute left-6 lg:left-8 z-0 pointer-events-none select-none"
            style={{ top: todayPosition !== null ? `${todayPosition}px` : 0 }}
          >
            <div className="relative flex items-center">
              <div className="absolute -left-14 md:-left-16 inline-flex bg-red-100 text-red-700 px-2 py-0.5 rounded-full text-[10px] font-medium shadow-sm border border-red-200 uppercase tracking-wide">
                Today
              </div>
              <div className="w-3 h-3 bg-red-500 rounded-full border-2 border-white shadow"></div>
            </div>
          </div>

          {events.map((event, index) => {
            const isPassed = isEventPassed(event.date);
            const isToday = isEventToday(event.date);
            const isPaid = Boolean(event.isPaid);
            const isOverdue = isPassed && !isPaid && event.type === 'payment';

            return (
              <div key={event.id} className="relative flex items-start mb-8">
                {/* Timeline Dot */}
                <div className="flex-shrink-0 w-12 lg:w-16 flex justify-center">
                  <div
                    ref={el => {
                      dotRefs.current[index] = el;
                    }}
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                    isPaid
                      ? 'bg-green-500 border-green-500'
                      : isOverdue
                      ? 'bg-orange-100 border-orange-300'
                      : isToday
                      ? 'bg-blue-500 border-blue-500 animate-pulse'
                      : 'bg-white border-gray-300'
                  }`}
                  >
                    {isPaid && <CheckCircle className="w-2 h-2 text-white" />}
                  </div>
                </div>

                {/* Event Card */}
                <div className={`flex-1 ml-4 lg:ml-6 bg-white rounded-2xl shadow-sm border transition-all duration-300 ${
                  isToday
                    ? 'border-blue-300 shadow-lg scale-105'
                    : isPaid
                    ? 'border-green-200'
                    : isOverdue
                    ? 'border-orange-200'
                    : 'border-gray-200'
                }`}>
                  <div className="p-5 lg:p-6">
                    <div className="flex items-center justify-between mb-2 lg:mb-3">
                      <h3 className="font-semibold text-gray-900">{event.description}</h3>
                      <div className={`text-lg lg:text-xl font-bold ${
                        event.type === 'completed' ? 'text-green-600' : 'text-blue-600'
                      }`}>
                        {event.amount.toLocaleString()} JOD
                      </div>
                    </div>
                    
                    <div className="text-sm lg:text-base text-gray-600 mb-3">
                      {formatDate(event.date)}
                    </div>
                    
                    {event.details && (
                      <div className="space-y-1 lg:space-y-2">
                        {event.details.map((detail, detailIndex) => (
                          <div key={detailIndex} className="text-xs lg:text-sm text-gray-500 flex items-center">
                            <ArrowDown className="w-3 h-3 mr-1 text-gray-400" />
                            {detail}
                          </div>
                        ))}
                      </div>
                    )}
                    
                    {(isToday || isPaid || isOverdue) && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {isToday && (
                          <div className="px-3 py-1 bg-blue-100 text-blue-700 text-xs lg:text-sm rounded-full inline-block">
                            Today
                          </div>
                        )}
                        {isPaid && (
                          <div className="px-3 py-1 bg-green-100 text-green-700 text-xs lg:text-sm rounded-full inline-block">
                            Paid
                          </div>
                        )}
                        {isOverdue && (
                          <div className="px-3 py-1 bg-orange-100 text-orange-700 text-xs lg:text-sm rounded-full inline-block">
                            Overdue — not paid yet
                          </div>
                        )}
                      </div>
                    )}

                    <div className="mt-4">
                      <button
                        onClick={() => handleAddEventToCalendar(event)}
                        className="inline-flex items-center px-3 py-1.5 rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors text-xs lg:text-sm"
                      >
                        <Calendar className="w-3 h-3 mr-1.5" />
                        Add to Calendar
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        
        {/* Completion Message */}
        <div className="text-center mt-8 p-6 lg:p-8 bg-green-50 rounded-3xl border border-green-200">
          <div className="text-green-700 font-semibold mb-2 lg:text-lg">
            🎉 All debts will be fully paid by May 12, 2026
          </div>
          <div className="text-sm lg:text-base text-green-600">
            Thank you for your patience and support! ❤️
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;