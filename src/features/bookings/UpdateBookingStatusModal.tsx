// "use client";

// import { useEffect } from "react";
// import { Controller, useForm } from "react-hook-form";
// import { CalendarCheck, Loader2, X } from "lucide-react";
// import { SelectField } from "@/components/ui/SelectField";
// import type { BookingRequest, BookingRequestStatus } from "@/types/booking";
// import { useUpdateBookingStatusMutation } from "./admin-bookings.hooks";

// type BookingStatusFormValues = {
//   status: BookingRequestStatus;
//   adminNotes: string;
// };

// type UpdateBookingStatusModalProps = {
//   open: boolean;
//   onClose: () => void;
//   booking?: BookingRequest | null;
// };

// const statusOptions: {
//   label: string;
//   value: BookingRequestStatus;
//   description: string;
// }[] = [
//   {
//     label: "Pending",
//     value: "PENDING",
//     description: "Waiting for admin review",
//   },
//   {
//     label: "Contacted",
//     value: "CONTACTED",
//     description: "Customer or campaign was contacted",
//   },
//   {
//     label: "Approved",
//     value: "APPROVED",
//     description: "Booking request is approved",
//   },
//   {
//     label: "Rejected",
//     value: "REJECTED",
//     description: "Request was declined",
//   },
//   {
//     label: "Cancelled",
//     value: "CANCELLED",
//     description: "Request was cancelled",
//   },
// ];

// export function UpdateBookingStatusModal({
//   open,
//   onClose,
//   booking,
// }: UpdateBookingStatusModalProps) {
//   const updateMutation = useUpdateBookingStatusMutation();

//   const {
//     control,
//     register,
//     handleSubmit,
//     reset,
//     formState: { errors },
//   } = useForm<BookingStatusFormValues>({
//     defaultValues: {
//       status: "CONTACTED",
//       adminNotes: "",
//     },
//   });

//   useEffect(() => {
//     if (!open) return;

//     reset({
//       status: booking?.status || "CONTACTED",
//       adminNotes: booking?.adminNotes || "",
//     });
//   }, [booking, open, reset]);

//   if (!open || !booking) return null;

//   const selectedBooking = booking;

//   async function onSubmit(values: BookingStatusFormValues) {
//     await updateMutation.mutateAsync({
//       bookingRequestId: selectedBooking.id,
//       payload: {
//         status: values.status,
//         adminNotes: values.adminNotes,
//       },
//     });

//     onClose();
//   }

//   return (
//     <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
//       <button
//         type="button"
//         aria-label="Close modal"
//         onClick={onClose}
//         className="absolute inset-0 bg-[#071527]/45 backdrop-blur-sm"
//       />

//       <div className="sela-glass relative z-10 w-full max-w-xl rounded-4xl p-6">
//         <div className="flex items-start justify-between gap-4">
//           <div>
//             <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F5A623]/15 text-[#122B4E]">
//               <CalendarCheck className="h-6 w-6" />
//             </div>

//             <h2 className="mt-4 text-2xl font-black text-[#071527]">
//               Update booking status
//             </h2>

//             <p className="mt-2 text-sm leading-6 text-slate-500">
//               Manage request from{" "}
//               <span className="font-bold text-[#122B4E]">
//                 {selectedBooking.customerCompany || "Customer"}
//               </span>
//               .
//             </p>
//           </div>

//           <button
//             type="button"
//             onClick={onClose}
//             className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-[#122B4E] shadow-sm transition hover:bg-red-50 hover:text-red-500"
//           >
//             <X className="h-5 w-5" />
//           </button>
//         </div>

//         <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
//           <Controller
//             name="status"
//             control={control}
//             rules={{
//               required: "Status is required",
//             }}
//             render={({ field }) => (
//               <SelectField
//                 label="Status"
//                 value={field.value}
//                 onChange={(value) =>
//                   field.onChange(value as BookingRequestStatus)
//                 }
//                 options={statusOptions}
//                 error={errors.status?.message}
//               />
//             )}
//           />

//           <label className="block">
//             <span className="mb-2 block text-sm font-bold text-[#122B4E]">
//               Admin notes
//             </span>

//             <textarea
//               {...register("adminNotes")}
//               rows={5}
//               className="w-full resize-none rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-sm font-medium outline-none transition focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
//               placeholder="Customer contacted by operations team."
//             />
//           </label>

//           <button
//             type="submit"
//             disabled={updateMutation.isPending}
//             className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-5 py-4 text-sm font-bold text-white shadow-xl shadow-[#122B4E]/20 transition hover:-translate-y-0.5 hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-70"
//           >
//             {updateMutation.isPending && (
//               <Loader2 className="h-4 w-4 animate-spin" />
//             )}
//             Save status
//           </button>
//         </form>
//       </div>
//     </div>
//   );
// }
