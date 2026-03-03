export const mockSessions = [
  {
    id: "session-1",
    name: "Keynote: The Future of AI",
    type: "KEYNOTE",
    startTime: "2025-07-21T09:00:00Z",
    endTime: "2025-07-21T10:30:00Z",
    room: "Main Auditorium",
    capacity: 500,
    conference: {
      id: "conf-1",
      shortName: "ICML 2025",
    },
    track: {
      id: "track-2",
      name: "Deep Learning",
    },
    _count: {
      presentations: 1,
    },
  },
  {
    id: "session-2",
    name: "Medical AI Applications",
    type: "TECHNICAL",
    startTime: "2025-07-21T11:00:00Z",
    endTime: "2025-07-21T12:30:00Z",
    room: "Hall A",
    capacity: 200,
    conference: {
      id: "conf-1",
      shortName: "ICML 2025",
    },
    track: {
      id: "track-1",
      name: "Healthcare & Medical AI",
    },
    _count: {
      presentations: 5,
    },
  },
  {
    id: "session-3",
    name: "Panel: Ethics in AI",
    type: "PANEL",
    startTime: "2025-08-15T14:00:00Z",
    endTime: "2025-08-15T16:00:00Z",
    room: "Conference Room 3",
    capacity: 150,
    conference: {
      id: "conf-2",
      shortName: "ACL 2025",
    },
    track: {
      id: "track-3",
      name: "AI Ethics & Society",
    },
    _count: {
      presentations: 0,
    },
  },
  {
    id: "session-4",
    name: "Poster Session A",
    type: "POSTER",
    startTime: "2025-07-22T16:00:00Z",
    endTime: "2025-07-22T18:00:00Z",
    room: "Exhibition Hall",
    capacity: 300,
    conference: {
      id: "conf-1",
      shortName: "ICML 2025",
    },
    track: null,
    _count: {
      presentations: 32,
    },
  },
]
