import { useEffect, useState } from "react";
import axiosClient from "../api/axiosClient";

export default function Camiones() {
  const [camiones, setCamiones] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [camionForm, setCamionForm] = useState({ id: null, placa: "", modelo: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    obtenerCamiones();
  }, []);

  const obtenerCamiones = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get("/camiones");
      // Dependiendo de cómo Laravel retorna los datos
      setCamiones(res.data.data || res.data || []);
    } catch (error) {
      console.error("Error cargando camiones:", error);
      alert("Error al cargar los camiones");
    } finally {
      setLoading(false);
    }
  };

  const abrirCrear = () => {
    setCamionForm({ id: null, placa: "", modelo: "" });
    setErrors({});
    setEditMode(false);
    setShowModal(true);
  };

  const abrirEditar = (camion) => {
    setCamionForm({ 
      id: camion.id, 
      placa: camion.placa, 
      modelo: camion.modelo 
    });
    setErrors({});
    setEditMode(true);
    setShowModal(true);
  };

  const guardarCamion = async (e) => {
    e.preventDefault();
    setErrors({});
    setSubmitting(true);
    
    try {
      const dataToSend = {
        placa: camionForm.placa,
        modelo: camionForm.modelo,
      };
      
      console.log("Enviando datos:", dataToSend);
      console.log("Edit mode:", editMode);
      console.log("Camion ID:", camionForm.id);
      
      let response;
      if (editMode) {
        // IMPORTANTE: Laravel route model binding espera el ID en la URL
        response = await axiosClient.put(`/camiones/${camionForm.id}`, dataToSend);
        console.log("Respuesta PUT:", response.data);
      } else {
        response = await axiosClient.post("/camiones", dataToSend);
        console.log("Respuesta POST:", response.data);
      }
      
      setShowModal(false);
      obtenerCamiones(); // Refrescar la lista
      
    } catch (error) {
      console.error("Error completo:", error);
      
      // Manejo de errores de validación Laravel (422)
      if (error.response?.status === 422) {
        const validationErrors = error.response.data.errors || {};
        setErrors(validationErrors);
        
        // Mostrar errores en consola para debug
        Object.keys(validationErrors).forEach(key => {
          console.error(`Error en ${key}:`, validationErrors[key]);
        });
      } else if (error.response?.status === 404) {
        alert("El camión no fue encontrado. Puede que ya haya sido eliminado.");
      } else if (error.response?.status === 500) {
        alert("Error interno del servidor. Verifica los logs de Laravel.");
      } else {
        alert("Error: " + (error.response?.data?.message || error.message));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const eliminarCamion = async (id) => {
    if (!confirm("¿Seguro que quieres eliminar este camión?")) return;

    try {
      await axiosClient.delete(`/camiones/${id}`);
      obtenerCamiones();
    } catch (error) {
      console.error("Error eliminando camión:", error);
      alert("Error: " + (error.response?.data?.message || error.message));
    }
  };

  return (
    <div className="p-4">
      <h2 className="text-2xl font-bold mb-4">Gestión de Camiones</h2>
      <button 
        onClick={abrirCrear} 
        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded"
      >
        Nuevo Camión
      </button>

      {loading ? (
        <div className="mt-4 text-center">Cargando...</div>
      ) : (
        <table className="w-full mt-6 border">
          <thead>
            <tr className="bg-gray-200">
              <th className="p-2 border">ID</th>
              <th className="p-2 border">Placa</th>
              <th className="p-2 border">Modelo</th>
              <th className="p-2 border">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {camiones.length > 0 ? (
              camiones.map((c) => (
                <tr key={c.id}>
                  <td className="border p-2">{c.id}</td>
                  <td className="border p-2">{c.placa}</td>
                  <td className="border p-2">{c.modelo}</td>
                  <td className="border p-2 space-x-2">
                    <button 
                      onClick={() => abrirEditar(c)} 
                      className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1 rounded"
                    >
                      Editar
                    </button>
                    <button 
                      onClick={() => eliminarCamion(c.id)} 
                      className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded"
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="4" className="border p-4 text-center">
                  No hay camiones registrados
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center">
          <div className="bg-white p-6 rounded w-96">
            <h3 className="text-xl mb-4 font-bold">
              {editMode ? "Editar Camión" : "Nuevo Camión"}
            </h3>
            <form onSubmit={guardarCamion}>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Placa *</label>
                <input
                  type="text"
                  value={camionForm.placa}
                  onChange={(e) => setCamionForm({ ...camionForm, placa: e.target.value })}
                  placeholder="Ej: ABC-123"
                  className={`w-full p-2 border rounded ${errors.placa ? 'border-red-500' : 'border-gray-300'}`}
                  required
                  disabled={submitting}
                />
                {errors.placa && (
                  <div className="text-red-500 text-sm mt-1">
                    {errors.placa.map((error, index) => (
                      <div key={index}>{error}</div>
                    ))}
                  </div>
                )}
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Modelo *</label>
                <input
                  type="text"
                  value={camionForm.modelo}
                  onChange={(e) => setCamionForm({ ...camionForm, modelo: e.target.value })}
                  placeholder="Ej: Volvo FH16"
                  className={`w-full p-2 border rounded ${errors.modelo ? 'border-red-500' : 'border-gray-300'}`}
                  required
                  disabled={submitting}
                />
                {errors.modelo && (
                  <div className="text-red-500 text-sm mt-1">
                    {errors.modelo.map((error, index) => (
                      <div key={index}>{error}</div>
                    ))}
                  </div>
                )}
              </div>
              
              <div className="flex justify-end space-x-2 mt-4">
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)} 
                  className="bg-gray-500 hover:bg-gray-600 text-white px-3 py-1 rounded"
                  disabled={submitting}
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded flex items-center"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <svg className="animate-spin h-4 w-4 mr-2 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Guardando...
                    </>
                  ) : (
                    "Guardar"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}