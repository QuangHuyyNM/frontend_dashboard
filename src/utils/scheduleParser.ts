export const ScheduleParser = {
    dayMap: { 'T2': 1, 'T3': 2, 'T4': 3, 'T5': 4, 'T6': 5, 'T7': 6, 'CN': 0 } as Record<string, number>,
    
    parseTimeRange(timeString: string) {
        const match = timeString.match(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/);
        if (!match) return null;
        const [, startHour, startMin, endHour, endMin] = match.map(Number);
        if (isNaN(startHour) || isNaN(startMin) || isNaN(endHour) || isNaN(endMin)) return null;
        return {
            start: startHour * 60 + startMin,
            end: endHour * 60 + endMin
        };
    },

    parse(scheduleString: string) {
        if (!scheduleString) return null;
        const parts = scheduleString.split(',');
        const dayPart = parts.slice(0, -1).join(',').trim() || parts[0].trim();
        const timePart = parts.length > 1 ? parts[parts.length - 1].trim() : '';

        const timeRange = this.parseTimeRange(timePart);
        if (!timeRange) return null;
        
        const days = new Set<number>();
        const dayTokens = dayPart.match(/T[2-7]|CN/g) || [];
        dayTokens.forEach(token => {
            if (this.dayMap[token] !== undefined) {
                days.add(this.dayMap[token]);
            }
        });

        if (days.size === 0) return null;

        return {
            days: Array.from(days),
            timeRange: timeRange
        };
    }
};