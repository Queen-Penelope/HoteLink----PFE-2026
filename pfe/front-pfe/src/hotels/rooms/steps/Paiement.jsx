import React from 'react'
import { ChevronLeft, ChevronRight, Percent, Coins, Wallet } from 'lucide-react'

const ALL_CURRENCIES = [
  { code: 'TND' }, { code: 'EUR' }, { code: 'USD' }, { code: 'GBP' },
  { code: 'CAD' }, { code: 'AED' }, { code: 'SAR' }, { code: 'DZD' }, { code: 'MAD' }
].sort((a, b) => a.code.localeCompare(b.code));

function Paiement({ data, setData, onNext, onBack }) {
  const price = parseFloat(data.pricePerNight);
  const agencyRate = parseFloat(data.agencyPercentage);

  const isValid =
    data.currency &&
    !isNaN(price) &&
    price > 0 &&
    !isNaN(agencyRate) &&
    agencyRate >= 0 &&
    data.paymentMethod;

  const agencyFee = (price || 0) * ((agencyRate || 0) / 100);
  const hotelRevenue = (price || 0) - agencyFee;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">

      {/* INPUTS */}
      <div className="grid grid-cols-4 gap-4 bg-base-50 p-6 rounded-[35px] border border-base-200">

        {/* CURRENCY */}
        <div className="form-control col-span-1">
          <label className="label">
            <span className="label-text font-black opacity-40 uppercase text-[10px] tracking-widest">
              devise
            </span>
          </label>

          <select
            value={data.currency || ''}
            onChange={(e) => setData({ ...data, currency: e.target.value })}
            className={`select select-bordered rounded-xl font-black h-12 bg-white ${
              !data.currency ? 'border-error' : ''
            }`}
          >
            <option value="" disabled>--</option>
            {ALL_CURRENCIES.map(c => (
              <option key={c.code} value={c.code}>{c.code}</option>
            ))}
          </select>
        </div>

        {/* PRICE */}
        <div className="form-control col-span-2">
          <label className="label">
            <span className="label-text font-black opacity-40 uppercase text-[10px] tracking-widest">
              prix / nuit
            </span>
          </label>

          <div className="relative">
            <input
              type="number"
              value={data.pricePerNight || ''}
              onChange={(e) => setData({ ...data, pricePerNight: e.target.value })}
              className={`input input-bordered w-full rounded-xl font-black h-12 pr-12 ${
                (!data.pricePerNight || price <= 0) ? 'border-error' : ''
              }`}
              placeholder="0.00"
            />

            <span className="absolute right-4 top-1/2 -translate-y-1/2 font-black text-[10px] opacity-20 uppercase">
              {data.currency || ''}
            </span>
          </div>
        </div>

        {/* COMMISSION */}
        <div className="form-control col-span-1">
          <label className="label">
            <span className="label-text font-black opacity-40 uppercase text-[10px] tracking-widest">
              comm. (%)
            </span>
          </label>

          <div className="relative">
            <input
              type="number"
              value={data.agencyPercentage || ''}
              onChange={(e) => setData({ ...data, agencyPercentage: e.target.value })}
              className={`input input-bordered w-full rounded-xl font-black h-12 ${
                (!data.agencyPercentage || agencyRate < 0) ? 'border-error' : ''
              }`}
            />
            <Percent size={14} className="absolute right-3 top-1/2 -translate-y-1/2 opacity-30"/>
          </div>
        </div>
      </div>

      {/* REVENUE */}
      <div className="bg-white border-2 border-base-300 rounded-[40px] overflow-hidden shadow-sm">
        <div className="p-4 border-b border-base-100 flex justify-between bg-base-50/50 px-8">
          <span className="text-[10px] font-black uppercase opacity-30 tracking-[0.2em]">
            ventilation des revenus
          </span>
          <Coins size={14} className="opacity-20"/>
        </div>

        <div className="p-8 grid grid-cols-2 gap-8 items-center">

          <div className="space-y-4">

            <div className="flex justify-between">
              <span className="text-[10px] font-bold uppercase opacity-40">revenu hôtel</span>
              <span className="font-black text-sm">
                {hotelRevenue.toFixed(2)} {data.currency}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-[10px] font-bold uppercase opacity-40">part agence</span>
              <span className="font-black text-sm text-error">
                -{agencyFee.toFixed(2)} {data.currency}
              </span>
            </div>

            <div className="h-px bg-base-100" />

            <div className="flex justify-between">
              <span className="text-[11px] font-black uppercase">total client</span>
              <span className="text-2xl font-black text-success">
                {price ? price.toFixed(2) : '0.00'}
              </span>
            </div>

          </div>

          <div className="bg-primary/5 rounded-[30px] p-6 text-center border border-primary/10">

            <p className="text-[9px] font-black uppercase opacity-40 mb-1">
              votre gain net
            </p>

            <p className="text-4xl font-black text-primary">
              {hotelRevenue.toFixed(2)}
            </p>

            <p className="text-[10px] font-black uppercase text-primary opacity-60">
              {data.currency}
            </p>

          </div>
        </div>
      </div>

      {/* PAYMENT METHOD */}
      <div className="space-y-4 px-2">

        <label className="text-[10px] font-black uppercase tracking-[0.2em] opacity-30 flex items-center gap-2">
          <Wallet size={12}/> mode de règlement
        </label>

        <div className="grid grid-cols-2 gap-4">

          {[
            { id: 'online', label: 'paiement en ligne' },
            { id: 'onsite', label: 'paiement sur place' }
          ].map((method) => (
            <label
              key={method.id}
              className={`flex items-center gap-4 p-5 border-2 rounded-[25px] cursor-pointer transition-all ${
                data.paymentMethod === method.id
                  ? 'border-primary bg-primary/5'
                  : 'border-base-200 opacity-60'
              }`}
            >

              <input
                type="radio"
                checked={data.paymentMethod === method.id}
                onChange={() => setData({ ...data, paymentMethod: method.id })}
                className="radio radio-primary radio-sm"
              />

              <span className="text-[11px] font-black uppercase tracking-widest">
                {method.label}
              </span>

            </label>
          ))}

        </div>
      </div>

      {/* NAVIGATION (LOCKED) */}
      <div className="flex gap-4 pt-6 border-t border-base-100">

        <button
          onClick={onBack}
          className="btn btn-ghost border-base-300 flex-1 h-16 rounded-[25px] font-black uppercase text-[10px] tracking-widest"
        >
          retour
        </button>

        <button
          onClick={() => isValid && onNext()}
          disabled={!isValid}
          className={`btn flex-[2] h-16 rounded-[25px] font-black uppercase text-[10px] tracking-widest shadow-2xl transition-all ${
            isValid
              ? 'btn-primary shadow-primary/20'
              : 'btn-disabled opacity-40 cursor-not-allowed'
          }`}
        >
          continuer <ChevronRight size={16} className="ml-1"/>
        </button>

      </div>

    </div>
  );
}

export default Paiement;