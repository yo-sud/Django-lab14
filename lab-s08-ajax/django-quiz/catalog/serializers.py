from django.contrib.auth.models import User
from rest_framework import serializers
from rest_framework.authtoken.models import Token
from rest_framework.exceptions import ValidationError

from .models import Category, Order, OrderItem, Product


class CategorySerializer(serializers.ModelSerializer):
    """Categoría compacta, reutilizable dentro del producto."""

    class Meta:
        model = Category
        fields = ['id', 'name', 'description']
        read_only_fields = ['id']


class ProductSerializer(serializers.ModelSerializer):
    # Lectura: la categoría va anidada, así el listado no exige otra petición.
    category = CategorySerializer(read_only=True)
    # Escritura: el cliente envía sólo el id de la categoría.
    category_id = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(),
        source='category',
        write_only=True,
    )
    # URL absoluta de la imagen, lista para usar en una etiqueta <img>.
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            'id',
            'name',
            'description',
            'price',
            'stock',
            'image',
            'image_url',
            'category',
            'category_id',
        ]
        read_only_fields = ['id']

    def get_image_url(self, obj):
        if not obj.image:
            return None
        request = self.context.get('request')
        if request is not None:
            return request.build_absolute_uri(obj.image.url)
        return obj.image.url


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name']
        read_only_fields = ['id']


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField(required=True)
    password = serializers.CharField(required=True, write_only=True)

    def validate(self, attrs):
        from django.contrib.auth import authenticate
        user = authenticate(username=attrs['username'], password=attrs['password'])
        if not user:
            raise ValidationError({'detail': 'Credenciales incorrectas.'})
        if not user.is_active:
            raise ValidationError({'detail': 'Usuario desactivado.'})
        token, _ = Token.objects.get_or_create(user=user)
        return {
            'user': UserSerializer(user).data,
            'token': token.key,
        }


class OrderItemSerializer(serializers.ModelSerializer):
    """Línea de pedido con referencia al producto y subtotal."""

    class Meta:
        model = OrderItem
        fields = ['id', 'product', 'quantity', 'unit_price', 'line_total']
        read_only_fields = ['id', 'unit_price', 'line_total']

    line_total = serializers.SerializerMethodField()

    def get_line_total(self, obj):
        return float(obj.unit_price * obj.quantity)


class OrderSerializer(serializers.ModelSerializer):
    """Pedido con líneas anidadas y total calculado."""

    items = OrderItemSerializer(many=True, read_only=True)
    items_data = serializers.ListSerializer(
        child=serializers.DictField(),
        write_only=True,
        required=True,
    )
    total = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = ['id', 'user', 'created_at', 'updated_at', 'status', 'items', 'items_data', 'total']
        read_only_fields = ['id', 'user', 'created_at', 'updated_at', 'status', 'total']

    def get_total(self, obj):
        return float(sum(item.line_total for item in obj.items.all()))

    def create(self, validated_data):
        items_data = validated_data.pop('items_data')
        user = self.context['request'].user

        order = Order.objects.create(user=user, **validated_data)

        for item_data in items_data:
            product_id = item_data['product_id']
            quantity = item_data['quantity']
            product = Product.objects.get(id=product_id)

            if product.stock < quantity:
                order.delete()
                raise ValidationError({
                    'detail': f'Stock insuficiente para {product.name}. Disponible: {product.stock}'
                })

            OrderItem.objects.create(
                order=order,
                product=product,
                quantity=quantity,
                unit_price=product.price,
            )

            product.stock -= quantity
            product.save(update_fields=['stock'])

        return order
