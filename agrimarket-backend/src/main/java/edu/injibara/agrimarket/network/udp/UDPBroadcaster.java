package edu.injibara.agrimarket.network.udp;

import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.nio.charset.StandardCharsets;

public final class UDPBroadcaster {
    private UDPBroadcaster() {}

    public static void broadcastAlert(String host, int port, String message) {
        try (DatagramSocket socket = new DatagramSocket()) {
            socket.setBroadcast(true);
            byte[] data = message.getBytes(StandardCharsets.UTF_8);
            DatagramPacket packet = new DatagramPacket(data, data.length, InetAddress.getByName(host), port);
            socket.send(packet);
        } catch (Exception e) {
            System.err.println("[UDP Broadcaster] Error: " + e.getMessage());
        }
    }
}