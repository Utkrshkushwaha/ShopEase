package com.utkrsh.shopease.service;

import com.utkrsh.shopease.dto.request.PlaceOrderRequest;
import com.utkrsh.shopease.dto.request.UpdateOrderStatusRequest;
import com.utkrsh.shopease.dto.response.OrderDetailsResponse;
import com.utkrsh.shopease.dto.response.OrderItemResponse;
import com.utkrsh.shopease.dto.response.OrderResponse;
import com.utkrsh.shopease.entity.Cart;
import com.utkrsh.shopease.entity.CartItem;
import com.utkrsh.shopease.entity.Order;
import com.utkrsh.shopease.entity.OrderItem;
import com.utkrsh.shopease.entity.Product;
import com.utkrsh.shopease.entity.User;
import com.utkrsh.shopease.enums.OrderStatus;
import com.utkrsh.shopease.repository.CartItemRepository;
import com.utkrsh.shopease.repository.CartRepository;
import com.utkrsh.shopease.repository.OrderItemRepository;
import com.utkrsh.shopease.repository.OrderRepository;
import com.utkrsh.shopease.repository.ProductRepository;
import com.utkrsh.shopease.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import java.math.BigDecimal;
import java.math.RoundingMode;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.PersistenceContext;
import java.util.ArrayList;
import java.util.Comparator;
import java.time.LocalDateTime;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    @PersistenceContext
    private EntityManager entityManager;

    public OrderService(
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            CartRepository cartRepository,
            CartItemRepository cartItemRepository,
            ProductRepository productRepository,
            UserRepository userRepository) {

        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
    }
    private String validateShippingAddress(
        String shippingAddress) {

    if (shippingAddress == null ||
            shippingAddress.isBlank()) {

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Shipping address is required");
    }

    shippingAddress = shippingAddress.trim();

    if (shippingAddress.length() > 500) {

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Shipping address cannot exceed 500 characters");
    }

    return shippingAddress;
}

private List<CartItem> getValidatedCartItems(Long userId) {

    Cart cart = cartRepository.findByUserIdForUpdate(userId)
            .orElseThrow(() ->
                    new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Cart not found"));

    List<CartItem> cartItems =
            cartItemRepository.findByCartId(cart.getId());

    if (cartItems.isEmpty()) {

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Cannot place an order with an empty cart");
    }

    return cartItems;
}
private BigDecimal validateProductAndGetPrice(
        CartItem cartItem) {

    Product product = cartItem.getProduct();

    entityManager.refresh(
            product, LockModeType.PESSIMISTIC_WRITE);

    Integer quantity = cartItem.getQuantity();

    if (quantity == null || quantity <= 0) {

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid product quantity");
    }

    if (product.getStockQuantity() == null ||
            quantity > product.getStockQuantity()) {

        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Insufficient stock for " + product.getName());
    }

    Double price = product.getPrice();

    if (price == null || !Double.isFinite(price)
            || price < 0) {

        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Invalid product price");
    }

    return BigDecimal.valueOf(price)
            .setScale(2, RoundingMode.HALF_UP);
}
private List<OrderItem> prepareOrderItems(
        Order order, List<CartItem> cartItems) {

    List<OrderItem> orderItems = new ArrayList<>();

    BigDecimal totalAmount = BigDecimal.ZERO;

    cartItems.sort(Comparator.comparing(
            item -> item.getProduct().getId()));

    for (CartItem cartItem : cartItems) {

        Product product = cartItem.getProduct();

        BigDecimal price =
                validateProductAndGetPrice(cartItem);

        Integer quantity = cartItem.getQuantity();

        BigDecimal subtotal = price.multiply(
                BigDecimal.valueOf(quantity));

        totalAmount = totalAmount.add(subtotal);

        OrderItem orderItem = new OrderItem();

        orderItem.setOrder(order);
        orderItem.setProduct(product);
        orderItem.setProductName(product.getName());
        orderItem.setQuantity(quantity);
        orderItem.setPriceAtPurchase(price);

        orderItems.add(orderItem);
    }

    order.setTotalAmount(totalAmount);

    return orderItems;
}
private void reduceStock(List<OrderItem> orderItems) {

    for (OrderItem orderItem : orderItems) {

        Product product = orderItem.getProduct();

        int remainingStock = product.getStockQuantity()
                - orderItem.getQuantity();

        if (remainingStock < 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Insufficient stock for " + product.getName());
        }

        product.setStockQuantity(remainingStock);
    }
}

@Transactional
public Order placeOrder(
        Long userId, PlaceOrderRequest request) {

    String shippingAddress =
            validateShippingAddress(request.getShippingAddress());

    List<CartItem> cartItems =
            getValidatedCartItems(userId);

    User user = userRepository.findById(userId)
            .orElseThrow(() ->
                    new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "User not found"));

    Order order = new Order();

    order.setUser(user);
    order.setShippingAddress(shippingAddress);
    order.setOrderDate(LocalDateTime.now());
    order.setStatus(OrderStatus.PLACED);

    List<OrderItem> orderItems =
            prepareOrderItems(order, cartItems);

    reduceStock(orderItems);

    Order savedOrder = orderRepository.save(order);

    orderItemRepository.saveAll(orderItems);

    cartItemRepository.deleteAll(cartItems);

    return savedOrder;
}

@Transactional(readOnly = true)
public List<OrderResponse> getOrderHistory(Long userId) {

    List<Order> orders = orderRepository
            .findByUserIdOrderByOrderDateDesc(userId);

    List<OrderResponse> responses = new ArrayList<>();

    for (Order order : orders) {
        responses.add(new OrderResponse(order));
    }

    return responses;
}
@Transactional(readOnly = true)
public OrderDetailsResponse getOrderDetails(
        Long userId, Long orderId) {

    Order order = orderRepository
            .findByIdAndUserId(orderId, userId)
            .orElseThrow(() ->
                    new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Order not found"));

    List<OrderItem> orderItems =
            orderItemRepository.findByOrderId(orderId);

    List<OrderItemResponse> items = new ArrayList<>();

    for (OrderItem item : orderItems) {
        items.add(new OrderItemResponse(item));
    }

    return new OrderDetailsResponse(
            new OrderResponse(order), items);
}
@Transactional
public OrderResponse cancelOrder(Long userId, Long orderId) {

    Order order = orderRepository
            .findLockedByIdAndUserId(orderId, userId)
            .orElseThrow(() ->
                    new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Order not found"));

    if (order.getStatus() != OrderStatus.PLACED &&
            order.getStatus() != OrderStatus.CONFIRMED) {

        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Order cannot be cancelled");
    }

    List<OrderItem> items =
            orderItemRepository.findByOrderId(orderId);

    items.sort(Comparator.comparing(
            item -> item.getProduct().getId()));

    for (OrderItem item : items) {

        Product product = item.getProduct();

        entityManager.refresh(
                product, LockModeType.PESSIMISTIC_WRITE);

        int restoredStock = Math.addExact(
                product.getStockQuantity(),
                item.getQuantity());

        product.setStockQuantity(restoredStock);
    }

    order.setStatus(OrderStatus.CANCELLED);

    return new OrderResponse(order);
}
@Transactional(readOnly = true)
public Page<OrderResponse> getAllOrders(
        int page, int size) {

    if (page < 0 || size < 1 || size > 100) {

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid pagination parameters");
    }

    PageRequest pageable = PageRequest.of(
            page,
            size,
            Sort.by(
                    Sort.Direction.DESC,
                    "orderDate", "id")
    );

    return orderRepository.findAll(pageable)
            .map(OrderResponse::new);
}
@Transactional(readOnly = true)
public OrderDetailsResponse getAdminOrderDetails(
        Long orderId) {

    Order order = orderRepository.findById(orderId)
            .orElseThrow(() ->
                    new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Order not found"));

    List<OrderItem> orderItems =
            orderItemRepository.findByOrderId(orderId);

    List<OrderItemResponse> items =
            new ArrayList<>();

    for (OrderItem item : orderItems) {
        items.add(new OrderItemResponse(item));
    }

    return new OrderDetailsResponse(
            new OrderResponse(order), items);
}

@Transactional
public OrderResponse updateOrderStatus(
        Long orderId,
        UpdateOrderStatusRequest request) {

    if (request.getStatus() == null ||
            request.getStatus().isBlank()) {

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Order status is required");
    }

    OrderStatus newStatus;

    try {
        newStatus = OrderStatus.valueOf(
                request.getStatus().trim()
                        .toUpperCase(java.util.Locale.ROOT));

    } catch (IllegalArgumentException ex) {

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid order status");
    }

    Order order = orderRepository
            .findLockedById(orderId)
            .orElseThrow(() ->
                    new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Order not found"));

    OrderStatus currentStatus = order.getStatus();

    boolean validTransition = switch (currentStatus) {

        case PLACED ->
                newStatus == OrderStatus.CONFIRMED;

        case CONFIRMED ->
                newStatus == OrderStatus.SHIPPED;

        case SHIPPED ->
                newStatus == OrderStatus.DELIVERED;

        case DELIVERED, CANCELLED -> false;
    };

    if (!validTransition) {

        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Invalid order status transition");
    }

    order.setStatus(newStatus);

    return new OrderResponse(order);
}

}