import { useState, useEffect } from 'react';
import './App.css';
import {Plane, Search, Calendar, Users, Clock, MapPin} from "lucide-react";
import * as React from "react";

// Define TypeScript interfaces
interface Airport {
    skyId: string;
    entityId: string;
    presentation: {
        title: string;
        suggestionTitle: string;
        subtitle: string;
    };
    navigation: {
        entityId: string;
        entityType: string;
        localizedName: string;
        relevantFlightParams: {
            skyId: string;
            entityId: string;
            flightPlaceType: string;
            localizedName: string;
        };
        relevantHotelParams: {
            entityId: string;
            entityType: string;
            localizedName: string;
        };
    };
}

interface Flight {
    id: number;
    airline: string;
    flightNumber: string;
    departure: {
        time: string;
        airport: string;
    };
    arrival: {
        time: string;
        airport: string;
    };
    duration: string;
    price: number;
    stops: number;
}

interface FormData {
    origin: string;
    destination: string;
    departureDate: string;
    returnDate: string;
    passengers: string;
    class: string;
}

interface SelectedAirport {
    display: string;
    skyId: string;
    entityId: string;
}

function App() {
    // Form state
    const [formData, setFormData] = useState<FormData>({
        origin: '',
        destination: '',
        departureDate: '',
        returnDate: '',
        passengers: '1',
        class: 'Economy'
    });

    // Selected airport data for API
    const [selectedOrigin, setSelectedOrigin] = useState<SelectedAirport | null>(null);
    const [selectedDestination, setSelectedDestination] = useState<SelectedAirport | null>(null);

    // API state
    const [originSuggestions, setOriginSuggestions] = useState<Airport[]>([]);
    const [destinationSuggestions, setDestinationSuggestions] = useState<Airport[]>([]);
    const [flights, setFlights] = useState<Flight[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [activeField, setActiveField] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Search airports when user types in origin/destination
    useEffect(() => {
        const searchAirports = async (query: string, setSuggestions: (airports: Airport[]) => void) => {
            if (query.length < 2) {
                setSuggestions([]);
                return;
            }

            try {
                setError(null);
                const response = await fetch(
                    `https://sky-scrapper.p.rapidapi.com/api/v1/flights/searchAirport?query=${encodeURIComponent(query)}`,
                    {
                        method: 'GET',
                        headers: {
                            'X-RapidAPI-Key': '89e40db7ccmshadeab6d29d07b7fp1fac5djsn74829ae57446',
                            'X-RapidAPI-Host': 'sky-scrapper.p.rapidapi.com'
                        }
                    }
                );

                if (!response.ok) {
                    throw new Error(`API error: ${response.status}`);
                }

                const data = await response.json();
                if (data.status && data.data) {
                    setSuggestions(data.data);
                } else {
                    setSuggestions([]);
                }
            } catch (error) {
                console.error('Error searching airports:', error);
                setError('Failed to search airports. Please try again.');
                setSuggestions([]);
            }
        };

        if (activeField === 'origin' && formData.origin) {
            searchAirports(formData.origin, setOriginSuggestions);
        } else if (activeField === 'destination' && formData.destination) {
            searchAirports(formData.destination, setDestinationSuggestions);
        }
    }, [formData.origin, formData.destination, activeField]);

    // Handle form input changes
    const handleInputChange = (field: keyof FormData, value: string) => {
        setFormData(prev => ({
            ...prev,
            [field]: value
        }));

        // Clear selected airport when user types
        if (field === 'origin') {
            setSelectedOrigin(null);
            setOriginSuggestions([]);
        } else if (field === 'destination') {
            setSelectedDestination(null);
            setDestinationSuggestions([]);
        }
    };

    // Handle airport selection
    const handleAirportSelect = (field: 'origin' | 'destination', airport: Airport) => {
        const selectedData = {
            display: airport.presentation.suggestionTitle,
            skyId: airport.skyId,
            entityId: airport.entityId
        };

        setFormData(prev => ({
            ...prev,
            [field]: airport.presentation.suggestionTitle
        }));

        if (field === 'origin') {
            setSelectedOrigin(selectedData);
            setOriginSuggestions([]);
        } else {
            setSelectedDestination(selectedData);
            setDestinationSuggestions([]);
        }
        setActiveField(null);
    };

    // Search flights
    const searchFlights = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        // Validate form
        if (!selectedOrigin || !selectedDestination) {
            setError('Please select both origin and destination airports from the suggestions');
            return;
        }

        if (!formData.departureDate) {
            setError('Please select a departure date');
            return;
        }

        setLoading(true);

        try {
            const searchParams = new URLSearchParams({
                originSkyId: selectedOrigin.skyId,
                destinationSkyId: selectedDestination.skyId,
                originEntityId: selectedOrigin.entityId,
                destinationEntityId: selectedDestination.entityId,
                date: formData.departureDate
            });

            console.log('Searching flights with params:', Object.fromEntries(searchParams));

            const response = await fetch(
                `https://sky-scrapper.p.rapidapi.com/api/v1/flights/searchFlights?${searchParams}`,
                {
                    method: 'GET',
                    headers: {
                        'X-RapidAPI-Key': '89e40db7ccmshadeab6d29d07b7fp1fac5djsn74829ae57446',
                        'X-RapidAPI-Host': 'sky-scrapper.p.rapidapi.com'
                    }
                }
            );

            if (!response.ok) {
                throw new Error(`Flight search failed: ${response.status}`);
            }

            const data = await response.json();
            console.log('Flight search response:', data);

            if (data.status && data.data) {
                setFlights(data.data);
            } else {
                setError('No flights found for your search criteria');
                setFlights([]);
            }
        } catch (error) {
            console.error('Error searching flights:', error);
            setError('Failed to search flights. Showing demo data instead.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
            {/* Header */}
            <header className="mb-8">
                <div className="bg-white rounded-xl shadow-sm py-4 px-6 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-lg flex items-center justify-center">
                            <Plane className="w-10 h-10 text-blue-600" />
                        </div>
                        <h1 className="text-2xl font-bold text-gray-800">Google Flights</h1>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <div className="container mx-auto px-4">
                {error && (
                    <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
                        {error}
                    </div>
                )}

                <div className="flex flex-col lg:flex-row gap-8">
                    {/* Search Form Box */}
                    <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl p-6 shadow-lg lg:w-1/2 xl:w-2/5">
                        <div className="mb-6">
                            <h2 className="text-2xl font-bold text-gray-800 mb-2">Find your perfect flight</h2>
                            <p className="text-gray-600">Search and compare flights from multiple airlines</p>
                        </div>

                        <form onSubmit={searchFlights}>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* From */}
                                <div className="mb-4 relative">
                                    <label htmlFor="origin" className="block text-gray-700 text-sm font-semibold mb-2">
                                        <MapPin className="inline w-4 h-4 text-blue-500 mr-1"/> From:
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="text"
                                            id="origin"
                                            value={formData.origin}
                                            onChange={(e) => handleInputChange('origin', e.target.value)}
                                            onFocus={() => setActiveField('origin')}
                                            placeholder="City or airport"
                                            className="shadow appearance-none border rounded-lg w-full py-3 px-4 pl-10 text-gray-700 leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                            required
                                        />
                                        <Search className="absolute left-3 top-3.5 h-4 w-4 text-gray-400" />
                                    </div>
                                    {originSuggestions.length > 0 && (
                                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                                            {originSuggestions.map((airport, index) => (
                                                <div
                                                    key={`${airport.skyId}-${index}`}
                                                    className="px-4 py-3 hover:bg-blue-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                                                    onClick={() => handleAirportSelect('origin', airport)}
                                                >
                                                    <div className="font-medium text-gray-800">
                                                        {airport.presentation.title}
                                                    </div>
                                                    <div className="text-sm text-gray-600">
                                                        {airport.presentation.subtitle}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* To */}
                                <div className="mb-4 relative">
                                    <label htmlFor="destination" className="block text-gray-700 text-sm font-semibold mb-2">
                                        <MapPin className="inline w-4 h-4 text-green-500 mr-1"/> To:
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="text"
                                            id="destination"
                                            value={formData.destination}
                                            onChange={(e) => handleInputChange('destination', e.target.value)}
                                            onFocus={() => setActiveField('destination')}
                                            placeholder="City or airport"
                                            className="shadow appearance-none border rounded-lg w-full py-3 px-4 pl-10 text-gray-700 leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                            required
                                        />
                                        <Search className="absolute left-3 top-3.5 h-4 w-4 text-gray-400" />
                                    </div>
                                    {destinationSuggestions.length > 0 && (
                                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                                            {destinationSuggestions.map((airport, index) => (
                                                <div
                                                    key={`${airport.skyId}-${index}`}
                                                    className="px-4 py-3 hover:bg-blue-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                                                    onClick={() => handleAirportSelect('destination', airport)}
                                                >
                                                    <div className="font-medium text-gray-800">
                                                        {airport.presentation.title}
                                                    </div>
                                                    <div className="text-sm text-gray-600">
                                                        {airport.presentation.subtitle}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Departure Date */}
                                <div className="mb-4">
                                    <label htmlFor="departureDate" className="block text-gray-700 text-sm font-semibold mb-2">
                                        <Calendar className="inline w-4 h-4 text-purple-500 mr-1" /> Departure Date:
                                    </label>
                                    <input
                                        type="date"
                                        id="departureDate"
                                        value={formData.departureDate}
                                        onChange={(e) => handleInputChange('departureDate', e.target.value)}
                                        className="shadow appearance-none border rounded-lg w-full py-3 px-4 text-gray-700 leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        required
                                    />
                                </div>

                                {/* Return Date */}
                                <div className="mb-4">
                                    <label htmlFor="returnDate" className="block text-gray-700 text-sm font-semibold mb-2">
                                        <Calendar className="inline w-4 h-4 text-red-500 mr-1" /> Return Date:
                                    </label>
                                    <input
                                        type="date"
                                        id="returnDate"
                                        value={formData.returnDate}
                                        onChange={(e) => handleInputChange('returnDate', e.target.value)}
                                        className="shadow appearance-none border rounded-lg w-full py-3 px-4 text-gray-700 leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    />
                                </div>

                                {/* Number of Passengers */}
                                <div className="mb-4">
                                    <label htmlFor="passengers" className="block text-gray-700 text-sm font-semibold mb-2">
                                        <Users className="inline w-4 h-4 text-yellow-500 mr-1" /> Passengers:
                                    </label>
                                    <select
                                        id="passengers"
                                        value={formData.passengers}
                                        onChange={(e) => handleInputChange('passengers', e.target.value)}
                                        className="shadow appearance-none border rounded-lg w-full py-3 px-4 text-gray-700 leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    >
                                        <option value="1">1 Passenger</option>
                                        <option value="2">2 Passengers</option>
                                        <option value="3">3 Passengers</option>
                                        <option value="4">4 Passengers</option>
                                        <option value="5">5+ Passengers</option>
                                    </select>
                                </div>

                                {/* Class */}
                                <div className="mb-4">
                                    <label htmlFor="class" className="block text-gray-700 text-sm font-semibold mb-2">
                                        <span className="text-indigo-500 mr-1"></span> Class:
                                    </label>
                                    <select
                                        id="class"
                                        value={formData.class}
                                        onChange={(e) => handleInputChange('class', e.target.value)}
                                        className="shadow appearance-none border rounded-lg w-full py-3 px-4 text-gray-700 leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    >
                                        <option value="Economy">Economy</option>
                                        <option value="Premium Economy">Premium Economy</option>
                                        <option value="Business">Business</option>
                                        <option value="First Class">First Class</option>
                                    </select>
                                </div>
                            </div>

                            {/* Search Button */}
                            <div className="mt-6">
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-bold py-3 px-6 rounded-lg w-full focus:outline-none focus:shadow-outline transition-all duration-300 hover:shadow-lg transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {loading ? (
                                        <>
                                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2 inline-block"></div>
                                            Searching...
                                        </>
                                    ) : (
                                        <>
                                            <Search className="inline w-4 h-4 mr-2" />
                                            Search Flights
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Results Section */}
                    <div className="lg:w-1/2 xl:w-3/5">
                        <div className="bg-white rounded-2xl shadow-sm p-6">
                            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 gap-4">
                                <h2 className="text-xl font-bold text-gray-800">
                                    {flights.length > 0 ? 'Available Flights' : 'Popular Destinations'}
                                </h2>
                                {flights.length > 0 && (
                                    <div className="text-sm text-gray-600">
                                        Found {flights.length} flights
                                    </div>
                                )}
                            </div>

                            {/* Flight Results */}
                            {loading ? (
                                <div className="flex justify-center items-center py-12">
                                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
                                </div>
                            ) : flights.length > 0 ? (
                                <div className="space-y-4">
                                    {flights.map((flight) => (
                                        <div key={flight.id} className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-shadow">
                                            <div className="flex justify-between items-start mb-3">
                                                <div>
                                                    <h3 className="font-bold text-gray-800 text-lg">{flight.airline}</h3>
                                                    <p className="text-sm text-gray-600">{flight.flightNumber}</p>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-2xl font-bold text-green-600">${flight.price}</div>
                                                    <div className="text-sm text-gray-500">per person</div>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between mb-3">
                                                <div className="text-center">
                                                    <div className="font-semibold text-gray-800">{flight.departure.time}</div>
                                                    <div className="text-sm text-gray-600">{flight.departure.airport}</div>
                                                </div>

                                                <div className="flex-1 px-4 text-center">
                                                    <div className="text-sm text-gray-500">{flight.duration}</div>
                                                    <div className="flex items-center justify-center">
                                                        <div className="h-px bg-gray-300 flex-1"></div>
                                                        <Plane className="text-gray-400 mx-2 h-4 w-4 transform rotate-90" />
                                                        <div className="h-px bg-gray-300 flex-1"></div>
                                                    </div>
                                                    <div className="text-xs text-gray-500 mt-1">
                                                        {flight.stops === 0 ? 'Nonstop' : `${flight.stops} stop${flight.stops > 1 ? 's' : ''}`}
                                                    </div>
                                                </div>

                                                <div className="text-center">
                                                    <div className="font-semibold text-gray-800">{flight.arrival.time}</div>
                                                    <div className="text-sm text-gray-600">{flight.arrival.airport}</div>
                                                </div>
                                            </div>

                                            <button className="w-full bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600 transition-colors font-medium">
                                                Select Flight
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                /* Popular Destinations (shown when no search results) */
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {/* Popular Destination Cards */}
                                    <div className="bg-gradient-to-br from-blue-50 to-indigo-100 rounded-xl p-4 border border-blue-100 cursor-pointer transition-all hover:shadow-md">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <h3 className="font-bold text-gray-800">New York</h3>
                                                <p className="text-sm text-gray-600">JFK → LHR</p>
                                            </div>
                                            <div className="bg-blue-100 text-blue-800 text-xs font-semibold px-2 py-1 rounded">$420</div>
                                        </div>
                                        <div className="mt-4 flex items-center text-xs text-gray-500">
                                            <Clock className="w-3 h-3 mr-1" />
                                            <span>7h 15m • Nonstop</span>
                                        </div>
                                    </div>

                                    <div className="bg-gradient-to-br from-green-50 to-emerald-100 rounded-xl p-4 border border-green-100 cursor-pointer transition-all hover:shadow-md">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <h3 className="font-bold text-gray-800">Tokyo</h3>
                                                <p className="text-sm text-gray-600">LAX → HND</p>
                                            </div>
                                            <div className="bg-green-100 text-green-800 text-xs font-semibold px-2 py-1 rounded">$780</div>
                                        </div>
                                        <div className="mt-4 flex items-center text-xs text-gray-500">
                                            <Clock className="w-3 h-3 mr-1" />
                                            <span>11h 30m • 1 stop</span>
                                        </div>
                                    </div>

                                    <div className="bg-gradient-to-br from-purple-50 to-violet-100 rounded-xl p-4 border border-purple-100 cursor-pointer transition-all hover:shadow-md">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <h3 className="font-bold text-gray-800">Paris</h3>
                                                <p className="text-sm text-gray-600">SFO → CDG</p>
                                            </div>
                                            <div className="bg-purple-100 text-purple-800 text-xs font-semibold px-2 py-1 rounded">$610</div>
                                        </div>
                                        <div className="mt-4 flex items-center text-xs text-gray-500">
                                            <Clock className="w-3 h-3 mr-1" />
                                            <span>10h 50m • Nonstop</span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default App;