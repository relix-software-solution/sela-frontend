// "use client";

// import { useEffect } from "react";
// import { Controller, useForm } from "react-hook-form";
// import { CalendarCheck, Loader2, X } from "lucide-react";
// import { SelectField } from "@/components/ui/SelectField";
// import type { BookingRequest, BookingRequestStatus } from "@/types/booking";
// import { useUpdatePartnerBookingStatusMutation } from "../partner-bookings.hooks";

// type BookingStatusFormValues = {
//   status: BookingRequestStatus;
//   partnerNotes: string;
// };

// type PartnerBookingStatusModalProps = {
//   open: boolean;
//   onClose: () => void;
//   booking?: BookingRequest | null;
// };

// const bookingStatusOptions = [
//   {
//     label: "Pending",
//     value: "PENDING",
//     description: "Request is waiting for review",
//   },
//   {
//     label: "Contacted",
//     value: "CONTACTED",
//     description: "Customer has been contacted",
//   },
//   {
//     label: "Approved",
//     value: "APPROVED",
//     description: "Booking can proceed",
//   },
//   {
//     label: "Rejected",
//     value: "REJECTED",
//     description: "Booking cannot proceed",
//   },
//   {
//     label: "Cancelled",
//     value: "CANCELLED",
//     description: "Request has been cancelled",
//   },
// ];

// export function PartnerBookingStatusModal({
//   open,
//   onClose,
//   booking,
// }: PartnerBookingStatusModalProps) {
//   const updateMutation = useUpdatePartnerBookingStatusMutation();

//   const {
//     control,
//     register,
//     handleSubmit,
//     reset,
//     formState: { errors },
//   } = useForm<BookingStatusFormValues>({
//     defaultValues: {
//       status: "CONTACTED",
//       partnerNotes: "",
//     },
//   });

//   useEffect(() => {
//     if (!open) return;

//     reset({
//       status: booking?.status || "CONTACTED",
//       partnerNotes: booking?.partnerNotes || "",
//     });
//   }, [booking, open, reset]);

//   if (!open || !booking) return null;

//   const selectedBooking = booking;

//   async function onSubmit(values: BookingStatusFormValues) {
//     await updateMutation.mutateAsync({
//       bookingRequestId: selectedBooking.id,
//       payload: {
//         status: values.status,
//         partnerNotes: values.partnerNotes,
//       },
//     });

//     onClose();
//   }

//   return (
//     <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
//       <button
//         type="button"
//         aria-label="Close modal"
//         onClick={onClose}
//         className="absolute inset-0 bg-[#071527]/55 backdrop-blur-md"
//       />

//       <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-4xl border border-white/70 bg-[#F7F8FA]/95 shadow-2xl shadow-[#071527]/25 backdrop-blur-2xl">
//         <div className="border-b border-white/70 bg-white/55 px-6 py-5">
//           <div className="flex items-start justify-between gap-4">
//             <div>
//               <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F5A623]/15 text-[#122B4E]">
//                 <CalendarCheck className="h-6 w-6" />
//               </div>

//               <h2 className="mt-4 text-2xl font-black text-[#071527]">
//                 Update booking request
//               </h2>

//               <p className="mt-2 text-sm leading-6 text-slate-500">
//                 Update the customer request status and add internal partner
//                 notes.
//               </p>
//             </div>

//             <button
//               type="button"
//               onClick={onClose}
//               className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[#122B4E] shadow-sm transition hover:bg-red-50 hover:text-red-500"
//             >
//               <X className="h-5 w-5" />
//             </button>
//           </div>
//         </div>

//         <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 p-6">
//           <Controller
//             control={control}
//             name="status"
//             rules={{ required: "Status is required" }}
//             render={({ field }) => (
//               <SelectField
//                 label="Status"
//                 value={field.value}
//                 onChange={field.onChange}
//                 error={errors.status?.message}
//                 options={bookingStatusOptions}
//               />
//             )}
//           />

//           <label className="block">
//             <span className="mb-2 block text-sm font-bold text-[#122B4E]">
//               Partner notes
//             </span>

//             <textarea
//               {...register("partnerNotes")}
//               rows={5}
//               className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-medium outline-none transition focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
//               placeholder="Customer contacted. Waiting for final confirmation."
//             />
//           </label>

//           <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
//             <button
//               type="button"
//               onClick={onClose}
//               disabled={updateMutation.isPending}
//               className="rounded-2xl bg-white px-5 py-3.5 text-sm font-black text-[#122B4E] shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
//             >
//               Cancel
//             </button>

//             <button
//               type="submit"
//               disabled={updateMutation.isPending}
//               className="flex items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-6 py-3.5 text-sm font-black text-white shadow-xl shadow-[#122B4E]/20 transition hover:-translate-y-0.5 hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-70"
//             >
//               {updateMutation.isPending && (
//                 <Loader2 className="h-4 w-4 animate-spin" />
//               )}
//               Save status
//             </button>
//           </div>
//         </form>
//       </div>
//     </div>
//   );
// }
