import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Navbar from '../../../components/Navbar'
import SidebarAgence from '../../../components/SidebarAgence'
import { ArrowLeft, Plus, Bed, Users, Timer, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../../../api/api'
import toast from 'react-hot-toast'

const RoomsAgence = () => {
    const { id: hotelId } = useParams()
    const navigate = useNavigate()
    const [rooms, setRooms] = useState([])
    const [loading, setLoading] = useState(true)
    const [currentPage, setCurrentPage] = useState(1)
    const roomsPerPage = 10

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
        const hasValidDiscount = room.discountPrice && room.discountExpires && new Date(room.discountExpires) > now
        return { isDiscounted: hasValidDiscount, activePrice: hasValidDiscount ? room.discountPrice : room.pricePerNight, oldPrice: room.pricePerNight }
    }

    const statusBadge = (status) => {
        const style = status === 'Available' ? "bg-green-50 text-green-600" : "bg-red-50 text-red-500"
        return (
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${style}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${status === 'Available' ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
                {status === 'Available' ? 'disponible' : 'occupée'}
            </span>
        )
    }

    const currentRooms = rooms.slice((currentPage - 1) * roomsPerPage, currentPage * roomsPerPage)
    const totalPages = Math.ceil(rooms.length / roomsPerPage)

    return (
        <div className="bg-base-200 min-h-screen lowercase">
            <Navbar />
            <div className="flex pt-20">
                <SidebarAgence />
                <div className="flex-1 ml-64 p-8">
                    <div className="max-w-6xl mx-auto">
                        <div className="flex justify-between items-end mb-8">
                            <div>
                                <button onClick={() => navigate(`/agency/hotels/${hotelId}`)} className="flex items-center gap-1.5 text-[10px] font-bold uppercase opacity-40 hover:opacity-100 mb-3 transition-all"><ArrowLeft size={11} /> retour à l'hôtel</button>
                                <h1 className="text-4xl font-black uppercase tracking-tighter italic">inventaire <span className="text-primary">chambres</span></h1>
                                <p className="text-[10px] opacity-40 uppercase tracking-[0.3em] mt-1 font-bold">gestion des disponibilités agence</p>
                            </div>
                            <button onClick={() => navigate(`/agency/hotels/${hotelId}/add-rooms`)} className="btn btn-sm btn-success text-white px-6 rounded-xl font-bold"><Plus size={16} /> ajouter</button>
                        </div>

                        <div className="bg-white rounded-[2rem] shadow-sm border border-base-200 overflow-hidden">
                            {loading ? <div className="flex justify-center py-24"><span className="loading loading-spinner loading-lg text-primary" /></div> : (
                                <table className="table table-sm w-full">
                                    <thead>
                                        <tr className="bg-base-100 text-[10px] uppercase opacity-40 border-b">
                                            <th className="py-4 pl-8">type</th><th className="py-4">pax</th><th className="py-4">unités</th><th className="py-4">prix / nuit</th><th className="py-4">statut</th><th className="text-right pr-8">actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-base-100">
                                        {currentRooms.map((room) => {
                                            const { isDiscounted, activePrice, oldPrice } = getRoomStatus(room)
                                            return (
                                                <tr key={room.id} onClick={() => navigate(`/agency/hotels/${hotelId}/rooms/${room.id}`)} className="hover:bg-base-50 cursor-pointer">
                                                    <td className="pl-8 py-4 font-semibold">{room.type}</td>
                                                    <td><span className="flex items-center gap-1"><Users size={11} /> {room.capacity}</span></td>
                                                    <td><span className="flex items-center gap-1"><Bed size={11} /> {room.count}</span></td>
                                                    <td>
                                                        {isDiscounted ? <div><p className="text-[10px] opacity-30 line-through italic">{oldPrice}</p><p className="text-sm font-bold text-green-600">{activePrice}</p></div> 
                                                        : <p className="text-sm font-semibold">{room.pricePerNight} <span className="text-[10px] opacity-30">{room.currency}</span></p>}
                                                    </td>
                                                    <td>{statusBadge(room.status)}</td>
                                                    <td className="pr-8 text-right"><button className="btn btn-xs btn-ghost text-primary font-bold">détails</button></td>
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
export default RoomsAgence;