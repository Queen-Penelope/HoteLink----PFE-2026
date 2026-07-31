import React, { useEffect, useState } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import Sidebar from '../../components/Sidebar'
import { ArrowLeft, Plus, Bed, Users, Timer, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../../api/api'
import toast from 'react-hot-toast'

const Rooms = () => {
    const { id: hotelId } = useParams()
    const navigate = useNavigate()
    const location = useLocation()
    const [rooms, setRooms] = useState([])
    const [loading, setLoading] = useState(true)
    const [currentPage, setCurrentPage] = useState(1)
    const roomsPerPage = 10

    // Grab the page we came from (hotels list page) if passed via state
    const fromPage = location.state?.fromPage

    useEffect(() => {
        const fetchRooms = async () => {
            try {
const res = await api.get(`/hotels/${hotelId}/rooms/my/rooms`)
                setRooms(res.data)
            } catch (err) {
                toast.error('erreur chargement')
            } finally {
                setLoading(false)
            }
        }
        fetchRooms()
    }, [hotelId])

    const getRoomStatus = (room) => {
        const now = new Date()
        const hasValidDiscount =
            room.discountPrice &&
            room.discountExpires &&
            new Date(room.discountExpires) > now
        return {
            isDiscounted: hasValidDiscount,
            activePrice: hasValidDiscount ? room.discountPrice : room.pricePerNight,
            oldPrice: room.pricePerNight,
        }
    }

    const handleDelete = async (e, roomId) => {
        e.stopPropagation()
        if (!window.confirm("supprimer ce type de chambre ?")) return
        try {
            await api.delete(`/hotels/${hotelId}/rooms/${roomId}`)
            setRooms(rooms.filter(r => r.id !== roomId))
            toast.success('supprimé avec succès')
        } catch (err) {
            toast.error('erreur lors de la suppression')
        }
    }

    const statusBadge = (status) => {
        if (status === 'Available') return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-green-50 text-green-600">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse inline-block" />
                disponible
            </span>
        )
        if (status === 'Occupied') return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-red-50 text-red-500">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 inline-block" />
                occupée
            </span>
        )
        return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-base-200 text-base-content/40">
                {status}
            </span>
        )
    }

    const indexOfLastRoom = currentPage * roomsPerPage
    const indexOfFirstRoom = indexOfLastRoom - roomsPerPage
    const currentRooms = rooms.slice(indexOfFirstRoom, indexOfLastRoom)
    const totalPages = Math.ceil(rooms.length / roomsPerPage)

    return (
        <div className="bg-base-200 min-h-screen lowercase">
            <Navbar />
            <div className="flex pt-20">
                <Sidebar />
                <div className="flex-1 ml-64 p-8">
                    <div className="max-w-6xl mx-auto">

                        {/* HEADER */}
                        <div className="flex justify-between items-end mb-8">
                            <div>
                                <button
                                    onClick={() => navigate(`/hotels/${hotelId}`)}
                                    className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest opacity-40 hover:opacity-100 mb-3 transition-all"
                                >
                                    <ArrowLeft size={11} /> retour à l'hôtel
                                </button>
                                <h1 className="text-4xl font-black uppercase tracking-tighter italic">
                                    inventaire <span className="text-primary">chambres</span>
                                </h1>
                                <p className="text-[10px] opacity-40 uppercase tracking-[0.3em] mt-1 font-bold">liste et disponibilité des chambres</p>
                            </div>

                            <button
                                onClick={() => navigate(`/hotels/${hotelId}/add-rooms`)}
                                className="btn btn-sm btn-success text-white flex items-center gap-1.5 px-6 rounded-xl shadow-md shadow-success/20 font-bold"
                            >
                                <Plus size={16} /> ajouter une chambre
                            </button>
                        </div>

                        {/* TABLE */}
                        <div className="bg-white rounded-3xl shadow-sm border border-base-200 overflow-hidden">
                            {loading ? (
                                <div className="flex justify-center py-24">
                                    <span className="loading loading-spinner loading-lg text-primary" />
                                </div>
                            ) : rooms.length === 0 ? (
                                <div className="text-center py-24 opacity-25 italic text-sm font-medium">
                                    aucune chambre n'a encore été ajoutée.
                                </div>
                            ) : (
                                <>
                                    <div className="overflow-x-auto">
                                        <div style={{ maxHeight: '60vh', overflowY: 'auto' }}>
                                            <table className="table table-sm w-full">
                                                <thead className="sticky top-0 z-10">
                                                    <tr className="bg-base-100 text-[10px] uppercase tracking-widest text-base-content/40 border-b border-base-200">
                                                        <th className="py-4 pl-8 text-primary font-bold">type</th>
                                                        <th className="font-bold">capacité</th>
                                                        <th className="font-bold">disponibles</th>
                                                        <th className="font-bold">lits</th>
                                                        <th className="font-bold">formule</th>
                                                        <th className="font-bold">prix / nuit</th>
                                                        <th className="font-bold">statut</th>
                                                        <th className="text-right pr-8 font-bold">actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-base-100">
                                                    {currentRooms.map((room) => {
                                                        const { isDiscounted, activePrice, oldPrice } = getRoomStatus(room)
                                                        return (
                                                            <tr
                                                                key={room.id}
                                                                onClick={() => navigate(`/hotels/${hotelId}/rooms/${room.id}`)}
                                                                className="hover:bg-base-50 transition-colors cursor-pointer"
                                                            >
                                                                <td className="pl-8 py-4">
                                                                    <span className="font-semibold text-sm block">{room.type}</span>
                                                                    <span className="text-[10px] opacity-30 uppercase font-medium tracking-tight">#{room.id}</span>
                                                                </td>
                                                                <td>
                                                                    <span className="flex items-center gap-1 font-medium text-sm">
                                                                        <Users size={11} className="opacity-25" /> {room.capacity}
                                                                    </span>
                                                                </td>
                                                                <td>
                                                                    <span className="flex items-center gap-1 font-medium text-sm">
                                                                        <Bed size={11} className="opacity-25" /> {room.count}
                                                                    </span>
                                                                </td>
                                                                <td>
                                                                    <span className="text-[10px] font-medium opacity-40 uppercase">
                                                                        {room.bedTypes?.join(', ') || '—'}
                                                                    </span>
                                                                </td>
                                                                <td>
                                                                    <span className="text-[10px] font-bold bg-base-100 px-2 py-1 rounded-lg opacity-70 uppercase">
                                                                        {room.formule ?? '—'}
                                                                    </span>
                                                                </td>
                                                                <td className="min-w-[130px]">
                                                                    {isDiscounted ? (
                                                                        <div>
                                                                            <p className="text-[10px] opacity-30 line-through italic">{oldPrice} {room.currency}</p>
                                                                            <p className="text-sm font-bold text-green-600">{activePrice} <span className="text-[10px] font-normal">{room.currency}</span></p>
                                                                            <p className="text-[9px] text-green-500 font-bold flex items-center gap-1 mt-0.5">
                                                                                <Timer size={9} /> expire {new Date(room.discountExpires).toLocaleDateString()}
                                                                            </p>
                                                                        </div>
                                                                    ) : (
                                                                        <p className="text-sm font-semibold">{room.pricePerNight} <span className="text-[10px] opacity-30 font-normal">{room.currency}</span></p>
                                                                    )}
                                                                </td>
                                                                <td>{statusBadge(room.status)}</td>
                                                                <td className="pr-8 text-right">
                                                                    <div className="flex gap-1.5 justify-end" onClick={e => e.stopPropagation()}>
                                                                        <button
                                                                            onClick={() => navigate(`/hotels/${hotelId}/rooms/${room.id}`)}
                                                                            className="btn btn-xs btn-ghost hover:btn-info hover:text-white rounded-lg font-medium"
                                                                        >voir</button>
                                                                        <button
                                                                            onClick={(e) => handleDelete(e, room.id)}
                                                                            className="btn btn-xs btn-ghost hover:btn-error hover:text-white rounded-lg font-medium text-error"
                                                                        >suppr.</button>
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        )
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>

                                    {/* PAGINATION */}
                                    <div className="px-6 py-4 border-t border-base-100 flex justify-between items-center bg-base-50">
                                        <span className="text-[10px] font-bold opacity-30 uppercase tracking-[0.2em] pl-2">
                                            {indexOfFirstRoom + 1}–{Math.min(indexOfLastRoom, rooms.length)} / {rooms.length} chambre{rooms.length > 1 ? 's' : ''}
                                        </span>
                                        <div className="flex items-center gap-2 pr-2">
                                            <span className="text-[10px] opacity-30 font-bold">{currentPage}/{totalPages}</span>
                                            <div className="join">
                                                <button
                                                    className="join-item btn btn-sm btn-ghost border-base-200 px-4 rounded-l-xl"
                                                    disabled={currentPage === 1}
                                                    onClick={() => setCurrentPage(p => p - 1)}
                                                ><ChevronLeft size={16} /></button>
                                                <button
                                                    className="join-item btn btn-sm btn-ghost border-base-200 px-4 rounded-r-xl"
                                                    disabled={currentPage === totalPages}
                                                    onClick={() => setCurrentPage(p => p + 1)}
                                                ><ChevronRight size={16} /></button>
                                            </div>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>

                    </div>
                </div>
            </div>
        </div>
    )
}

export default Rooms