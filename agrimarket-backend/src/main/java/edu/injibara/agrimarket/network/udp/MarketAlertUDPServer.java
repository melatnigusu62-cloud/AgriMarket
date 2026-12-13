package edu.injibara.agrimarket.network.udp;

import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.nio.charset.StandardCharsets;
import java.time.Instant;

public class MarketAlertUDPServer {
    public static final int PORT = 9091;

    public static void main(String[] args) {
        System.out.println("[UDP] MarketAlertUDPServer listening on port " + PORT);
        byte[] buf = new byte[2048];
        try (DatagramSocket socket = new DatagramSocket(PORT)) {
            while (true) {
                DatagramPacket packet = new DatagramPacket(buf, buf.length);
                socket.receive(packet);
                String msg = new String(packet.getData(), 0, packet.getLength(), StandardCharsets.UTF_8);
                System.out.println("[UDP ALERT " + Instant.now() + "] " + msg);
            }
        } catch (Exception e) {
            System.err.println("[UDP] Stopped: " + e.getMessage());
        }
    }
}