import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../config/Api";
import { formatDateIN } from "../utils/formatters";
import { toast } from "react-hot-toast";
import { Calendar, MapPin, CheckCircle2, QrCode, Gift } from "lucide-react";

const EventInvite = () => {
  const { eventId } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rsvp, setRsvp] = useState({
    name: "",
    phone: "",
    rsvpStatus: "Confirmed",
    plusOnes: 0,
    dietaryPreference: "Veg",
  });
  const [qrPass, setQrPass] = useState(null);

  useEffect(() => {
    api
      .get(`/api/events/public-invite/${eventId}`)
      .then((res) => setEvent(res.data.data))
      .catch(() => setEvent(null))
      .finally(() => setLoading(false));
  }, [eventId]);

  const handleSubmitRSVP = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post(`/api/events/public-invite/${eventId}/rsvp`, rsvp);
      setQrPass(res.data.data);
      toast.success("RSVP submitted!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to submit RSVP");
    }
  };

  const handleReserveGift = async (giftId) => {
    const guestName = rsvp.name || window.prompt("Enter your name to reserve this gift:");
    if (!guestName) return;
    try {
      const res = await api.post(`/api/events/public-invite/${eventId}/reserve-gift`, {
        giftId,
        guestName,
      });
      setEvent((prev) => ({ ...prev, giftRegistry: res.data.data }));
      toast.success("Gift reserved! Thank you.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not reserve gift");
    }
  };

  if (loading) return <div className="p-10 text-center">Loading Invitation...</div>;
  if (!event) return <div className="p-10 text-center text-red-600">Invitation not found.</div>;

  return (
    <div className="min-h-screen bg-orange-50/50 py-10 px-4">
      <div className="max-w-xl mx-auto bg-white rounded-2xl border border-orange-200 shadow-sm overflow-hidden">
        <div className="bg-orange-600 text-white p-6 text-center">
          <span className="text-xs font-bold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full">
            You Are Cordially Invited
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-3">{event.name}</h1>
          <p className="text-sm text-orange-100 mt-1">{event.eventCategory}</p>
        </div>

        <div className="p-6 space-y-5">
          <div className="space-y-2 text-sm text-slate-700 bg-stone-50 p-4 rounded-xl border border-slate-200">
            <p className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-orange-600" />
              <strong>{formatDateIN(event.eventDate)}</strong> ({event.startTime} - {event.endTime})
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-orange-600" />
              <span>
                {event.venueAddress ? `${event.venueAddress}, ` : ""}
                {event.city}
              </span>
            </p>
            {event.description && <p className="text-xs text-slate-600 pt-1">{event.description}</p>}
          </div>

          {event.functions?.length > 0 && (
            <div>
              <h3 className="font-bold text-sm text-slate-900 mb-2">Functions Schedule</h3>
              <div className="space-y-2">
                {event.functions.map((fn) => (
                  <div key={fn._id} className="p-3 rounded-lg border text-xs flex justify-between">
                    <strong>{fn.name}</strong>
                    <span>
                      {formatDateIN(fn.date)} • {fn.startTime}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {qrPass ? (
            <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
              <h3 className="font-bold text-emerald-900">
                RSVP {qrPass.rsvpStatus} for {qrPass.name}
              </h3>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-emerald-300 font-mono text-sm font-bold text-slate-900">
                <QrCode className="w-5 h-5 text-emerald-700" />
                <span>{qrPass.qrToken}</span>
              </div>
              <p className="text-xs text-emerald-700">
                Show this check-in code at the venue entrance.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmitRSVP} className="space-y-3 border-t pt-4">
              <h3 className="font-bold text-base text-slate-900">Confirm Your RSVP</h3>
              <input
                type="text"
                required
                placeholder="Your Full Name *"
                value={rsvp.name}
                onChange={(e) => setRsvp({ ...rsvp, name: e.target.value })}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="tel"
                  placeholder="Mobile (Optional)"
                  value={rsvp.phone}
                  onChange={(e) => setRsvp({ ...rsvp, phone: e.target.value })}
                  className="border rounded-lg px-3 py-2 text-sm"
                />
                <select
                  value={rsvp.rsvpStatus}
                  onChange={(e) => setRsvp({ ...rsvp, rsvpStatus: e.target.value })}
                  className="border rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="Confirmed">Attending</option>
                  <option value="Declined">Unable to Attend</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min="0"
                  placeholder="Accompanying Guests"
                  value={rsvp.plusOnes}
                  onChange={(e) => setRsvp({ ...rsvp, plusOnes: Number(e.target.value) })}
                  className="border rounded-lg px-3 py-2 text-sm"
                />
                <select
                  value={rsvp.dietaryPreference}
                  onChange={(e) => setRsvp({ ...rsvp, dietaryPreference: e.target.value })}
                  className="border rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="Veg">Pure Veg</option>
                  <option value="Jain">Jain Veg</option>
                  <option value="Non-Veg">Veg / Non-Veg</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-orange-600 text-white font-bold text-sm hover:bg-orange-700"
              >
                Submit RSVP & Get Check-In Code
              </button>
            </form>
          )}

          {event.giftRegistry?.length > 0 && (
            <div className="border-t pt-4">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5 mb-2">
                <Gift className="w-4 h-4 text-orange-600" />
                <span>Gift Registry</span>
              </h3>
              <div className="space-y-2">
                {event.giftRegistry.map((g) => (
                  <div
                    key={g._id}
                    className="p-3 rounded-lg border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <div>
                      <strong className="text-slate-900">{g.title}</strong>
                      <span className="text-slate-500 ml-2">({g.category || "Gift"})</span>
                    </div>
                    {g.reservedBy ? (
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">
                        Reserved by {g.reservedBy}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleReserveGift(g._id)}
                        className="px-2.5 py-1 rounded-lg bg-orange-600 text-white font-semibold hover:bg-orange-700"
                      >
                        Reserve
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EventInvite;
